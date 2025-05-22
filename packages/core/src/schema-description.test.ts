import { describe, it, expect } from 'vitest';
import { z } from 'zod/v4';

import {
  getBasicTypeDescription,
  getPropertyDescription,
  getStringConstraints,
  getNumberConstraints,
  getArrayConstraints,
  generateSchemaInfoForHint,
  formatExampleInNaturalLanguage,
  toSomeSchema,
  schemaIsType,
} from './schema-description.ts';
import type { Example, Hint } from './types.ts';

// Test helpers for building expected strings
function lines(...parts: string[]): string {
  return parts.join('\n');
}

function jsonBlock(obj: unknown): string {
  return '```json\n' + JSON.stringify(obj, null, 2) + '\n```';
}

describe('Schema Description', () => {
  describe('Basic Type Descriptions', () => {
    it('should correctly describe primitive types', () => {
      // Test various schema types (string, number, boolean, etc.)
      const stringSchema = toSomeSchema(z.string());
      const numberSchema = toSomeSchema(z.number());
      const booleanSchema = toSomeSchema(z.boolean());

      expect(getBasicTypeDescription(stringSchema)).toBe('A string value');
      expect(getBasicTypeDescription(numberSchema)).toBe('A number value');
      expect(getBasicTypeDescription(booleanSchema)).toBe('A boolean value (true or false)');
    });

    it('should correctly describe complex types', () => {
      const arraySchema = toSomeSchema(z.array(z.string()));
      const objectSchema = toSomeSchema(z.object({ name: z.string() }));

      expect(getBasicTypeDescription(arraySchema)).toBe('An array');
      expect(getBasicTypeDescription(objectSchema)).toBe('An object');
    });

    it('should handle schemas with descriptions', () => {
      const schema = toSomeSchema(z.string().describe('A custom string description'));
      expect(getBasicTypeDescription(schema)).toBe('A string value');
    });
  });

  describe('Constraint Extraction', () => {
    it('should extract string constraints', () => {
      const schema = toSomeSchema(
        z
          .string()
          .min(5)
          .max(100)
          .regex(/^[A-Z]/),
      );
      // Verify the schema is a string schema
      expect(schema.type).toBe('string');
      // Use proper type guard for string schema
      if (schemaIsType('string', schema)) {
        const constraints = getStringConstraints(schema);

        expect(constraints).toEqual(['min: 5', 'max: 100', 'pattern: ^[A-Z]']);
      } else {
        throw new Error('Schema should be a string schema');
      }
    });

    it('should extract number constraints', () => {
      const schema = toSomeSchema(z.number().min(0).max(10).multipleOf(2));
      expect(schema.type).toBe('number');
      // Use proper type guard for number schema
      if (schemaIsType('number', schema)) {
        const constraints = getNumberConstraints(schema);

        expect(constraints).toEqual(['min: 0', 'max: 10', 'multiple of: 2']);
      } else {
        throw new Error('Schema should be a number schema');
      }
    });

    it('should extract array constraints', () => {
      const schema = toSomeSchema(z.array(z.string()).min(1).max(5));
      expect(schema.type).toBe('array');
      // Use proper type guard for array schema
      if (schemaIsType('array', schema)) {
        const constraints = getArrayConstraints(schema);

        expect(constraints).toEqual(['min items: 1', 'max items: 5']);
      } else {
        throw new Error('Schema should be an array schema');
      }
    });

    it('should handle enum values correctly', () => {
      const schema = toSomeSchema(z.enum(['low', 'medium', 'high']).describe('Priority level'));
      // Verify the enum property directly
      expect(schema.enum).toBeDefined();
      const description = getPropertyDescription('priority', schema);

      // Type is undefined for enum schemas, so we check the content partially
      expect(description).toContain('priority:');
      expect(description).toContain('(Priority level)');
      expect(description).toContain('[one of: "low", "medium", "high"]');
    });
  });

  describe('Property Descriptions', () => {
    it('should format properties with types and descriptions', () => {
      const nameSchema = toSomeSchema(z.string().describe('User name'));
      const description = getPropertyDescription('name', nameSchema);

      expect(description).toBe('name: string (User name)');
    });

    it('should include constraints when available', () => {
      const ageSchema = toSomeSchema(z.number().min(18).describe('User age'));
      const description = getPropertyDescription('age', ageSchema, { includeConstraints: true });

      expect(description).toBe('age: number (User age) [min: 18]');
    });

    it('should mark required properties', () => {
      const emailSchema = toSomeSchema(z.email().describe('Email address'));
      const description = getPropertyDescription('email', emailSchema, {
        includeConstraints: true,
        required: true,
      });

      // Email validation includes pattern constraint and required
      expect(description).toContain('email: string (Email address)');
      expect(description).toContain('[');
      expect(description).toContain('required');
      expect(description).toContain('pattern:');
    });
  });

  describe('Hint Generation', () => {
    describe('Output Structure for Schema with Properties', () => {
      it('should generate appropriate guidance with description, schema and properties', () => {
        // Create a hint with an object schema and documentation
        const hint: Hint = {
          schema: z.object({
            name: z.string().min(3).describe('User name'),
            age: z.number().min(18).describe('User age'),
          }),
          doc: 'Create a user profile',
        };

        // Generate the guidance output directly - no mocks
        const result = generateSchemaInfoForHint('createUser', hint);

        // Verify the structure of the output
        expect(result).toContain('Description: Create a user profile');
        expect(result).toContain('## Expected response format');
        expect(result).toContain('- An object');
        expect(result).toContain('### Properties');

        // Verify name property details
        expect(result).toContain('* **name**: string');
        expect(result).toContain('User name');
        expect(result).toContain('min: 3');

        // Verify age property details
        expect(result).toContain('* **age**: number');
        expect(result).toContain('User age');
        expect(result).toContain('min: 18');

        // Verify the overall structure and order
        const descIndex = result.indexOf('Description:');
        const formatIndex = result.indexOf('## Expected response format');
        const propsIndex = result.indexOf('### Properties');

        // Check correct order of sections
        expect(descIndex).toBeLessThan(formatIndex);
        expect(formatIndex).toBeLessThan(propsIndex);
      });
    });

    describe('Output Structure for Examples', () => {
      it('should include a single example with the correct format', () => {
        const exampleObject = { message: 'Hello, world!' };
        const hint: Hint = {
          schema: z.object({ message: z.string() }),
          examples: [
            {
              args: ['Hello'],
              returns: exampleObject,
            },
          ],
        };

        const result = generateSchemaInfoForHint('greet', hint);

        // Verify example section header (singular for one example)
        expect(result).toContain('## Example');
        expect(result).not.toContain('## Examples'); // Should be singular

        // Verify example content
        expect(result).toContain('When called with "Hello"');
        expect(result).toContain(JSON.stringify(exampleObject, null, 2));

        // The result should have JSON code blocks
        expect(result).toContain('```json');
      });

      it('should handle multiple examples with correct numbering', () => {
        const hint: Hint = {
          schema: z.number(),
          examples: [
            { args: [5], returns: 25 },
            { args: [10], returns: 100 },
          ],
        };

        const result = generateSchemaInfoForHint('square', hint);

        // Verify examples section header uses the plural form for multiple examples
        expect(result).toContain('## Examples');

        // Check that the examples section only contains the plural form, not the singular form
        // We need to check that it's not followed by a space or newline, which would indicate
        // it's the singular form rather than part of the plural form
        const singularHeaderRegex = /## Example[^s]/; // '## Example' not followed by 's'
        expect(result).not.toMatch(singularHeaderRegex);

        // Verify the examples are included in the output
        // The first example
        expect(result).toContain('When called with 5');
        expect(result).toContain('```json\n25\n```');

        // The second example
        expect(result).toContain('When called with 10');
        expect(result).toContain('```json\n100\n```');

        // Verify both examples appear in the correct order
        const firstExampleIndex = result.indexOf('When called with 5');
        const secondExampleIndex = result.indexOf('When called with 10');
        expect(firstExampleIndex).toBeLessThan(secondExampleIndex);
      });
    });

    describe('Output Structure for Special Cases', () => {
      it('should handle hint with only documentation', () => {
        const hint: Hint = {
          doc: 'This is a documentation-only hint',
        };

        const result = generateSchemaInfoForHint('docOnly', hint);

        // Should only contain the description
        expect(result).toBe('Description: This is a documentation-only hint\n\n');
        expect(result).not.toContain('## Expected response format');
        expect(result).not.toContain('Example');
      });

      it('should handle complex nested schemas', () => {
        const hint: Hint = {
          schema: z.object({
            user: z.object({
              profile: z.object({
                details: z.object({
                  name: z.string(),
                  age: z.number(),
                }),
              }),
            }),
            settings: z.array(z.string()),
          }),
        };

        const result = generateSchemaInfoForHint('complexSchema', hint);

        // Check that the structure is properly explained
        expect(result).toContain('- An object');
        expect(result).toContain('* **user**: object');
        expect(result).toContain('* **settings**: array');
      });
    });

    describe('Integration with Hint Components', () => {
      it('should integrate schema, documentation and examples correctly', () => {
        const hint: Hint = {
          schema: z.object({
            query: z.string().min(1).describe('Search query'),
          }),
          doc: 'Search for content',
          examples: [
            { args: ['javascript'], returns: { results: ['JS tutorial', 'JS reference'] } },
          ],
        };

        const result = generateSchemaInfoForHint('search', hint);

        // Verify all components are present and in the correct order
        const descIndex = result.indexOf('Description:');
        const formatIndex = result.indexOf('## Expected response format');
        const exampleIndex = result.indexOf('## Example');

        // Check the ordering of sections
        expect(descIndex).toBeLessThan(formatIndex);
        expect(formatIndex).toBeLessThan(exampleIndex);

        // Verify the content of each section
        expect(result).toContain('Description: Search for content');
        expect(result).toContain('* **query**: string');
        expect(result).toContain('Search query');
        expect(result).toContain('min: 1');
        expect(result).toContain('When called with "javascript"');
        expect(result).toContain('"results"');
      });
    });
  });

  describe('Example Formatting', () => {
    it('should format examples with single arguments correctly', () => {
      const exampleObject = { status: 'success', data: [1, 2, 3] };
      const example: Example = {
        args: ['test'],
        returns: exampleObject,
      };

      const expectedFormat = lines(
        'When called with "test", the result should be:',
        '',
        jsonBlock(exampleObject),
      );

      expect(formatExampleInNaturalLanguage('testFunction', example)).toBe(expectedFormat);
    });

    it('should format examples with multiple arguments correctly', () => {
      const exampleObject = { profile: { name: 'name', age: 25 } };
      const example: Example = {
        args: ['name', 25],
        returns: exampleObject,
      };

      const expectedFormat = lines(
        'When called with ("name", 25), the result should be:',
        '',
        jsonBlock(exampleObject),
      );

      expect(formatExampleInNaturalLanguage('createProfile', example)).toBe(expectedFormat);
    });

    it('should format examples with complex return values', () => {
      const complexReturn = {
        items: [
          { id: 1, name: 'Item 1' },
          { id: 2, name: 'Item 2' },
        ],
        pagination: {
          total: 10,
          page: 1,
          limit: 2,
        },
      };

      const example: Example = {
        args: [{ page: 1, limit: 2 }],
        returns: complexReturn,
      };

      const expectedFormat = lines(
        'When called with {"page":1,"limit":2}, the result should be:',
        '',
        jsonBlock(complexReturn),
      );

      expect(formatExampleInNaturalLanguage('getItems', example)).toBe(expectedFormat);
    });
  });
});

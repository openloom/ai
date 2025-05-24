import { describe, it, expect } from 'vitest';
import { z } from 'zod/v4';

import { formatExampleInNaturalLanguage } from './prompt-structure.ts';
import {
  getBasicTypeDescription,
  getPropertyDescription,
  getStringConstraints,
  getNumberConstraints,
  getArrayConstraints,
  generateSchemaInfoForHint,
  toSomeSchema,
  schemaIsType,
} from './schema-description.ts';
import { expectOutput } from './test-utils.ts';
import type { Example, Hint } from './types.ts';

describe('Schema Description', () => {
  describe('Basic Type Descriptions', () => {
    it('should correctly describe primitive types', () => {
      // Test various schema types (string, number, boolean, etc.)
      const stringSchema = toSomeSchema(z.string());
      const numberSchema = toSomeSchema(z.number());
      const booleanSchema = toSomeSchema(z.boolean());

      expect(getBasicTypeDescription(stringSchema)).toBe('A string');
      expect(getBasicTypeDescription(numberSchema)).toBe('A number');
      expect(getBasicTypeDescription(booleanSchema)).toBe('A boolean');
    });

    it('should correctly describe complex types', () => {
      const arraySchema = toSomeSchema(z.array(z.string()));
      const objectSchema = toSomeSchema(z.object({ name: z.string() }));

      expect(getBasicTypeDescription(arraySchema)).toBe('An array');
      expect(getBasicTypeDescription(objectSchema)).toBe('An object');
    });

    it('should handle schemas with descriptions', () => {
      const schema = toSomeSchema(z.string().describe('A custom string description'));
      expect(getBasicTypeDescription(schema)).toBe('A string (A custom string description)');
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

      expectOutput(description).toEqual('priority: undefined (Priority level) [one of: "low", "medium", "high"]');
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

      // The actual pattern from z.email() is complex, so let's check if it contains the key parts
      expect(description).toContain('email: string (Email address)');
      expect(description).toContain('[pattern:');
      expect(description).toContain('required]');
    });
  });

  describe('Hint Generation', () => {
    describe('Output Structure for Schema with Properties', () => {
      it('should generate appropriate guidance with description, schema and properties', () => {
        // Create a hint with an object schema and documentation
        const hint: Hint = {
          doc: 'Test function documentation',
          returns: z.object({
            name: z.string().describe('The name of the item'),
            count: z.number().int().min(1).describe('The count of items')
          })
        };

        // Generate the guidance output directly - no mocks
        const result = generateSchemaInfoForHint('testFunction', hint);

        expectOutput(result).toEqual(`Test function documentation
Returns: An object with these properties:
- **name**: string (The name of the item)
- **count**: integer (The count of items) [min: 1, max: 9007199254740991]`);
      });
    });

    describe('Output Structure for Examples', () => {
      it('should include a single example with the correct format', () => {
        const exampleObject = { message: 'Hello, world!' };
        const hint: Hint = {
          returns: z.object({ message: z.string() }),
          examples: [
            {
              args: ['Hello'],
              returns: exampleObject,
            },
          ],
        };

        const result = generateSchemaInfoForHint('greet', hint);

        expectOutput(result).toEqual(`Returns: An object with these properties:
- **message**: string
Examples:
Example 1:
Input: [
  "Hello"
]
Output: {
  "message": "Hello, world!"
}`);
      });

      it('should handle multiple examples with correct numbering', () => {
        const hint: Hint = {
          returns: z.object({
            result: z.string()
          }),
          examples: [
            { args: [5], returns: 25 },
            { args: [10], returns: 100 },
          ],
        };

        const result = generateSchemaInfoForHint('square', hint);

        expectOutput(result).toEqual(`Returns: An object with these properties:
- **result**: string
Examples:
Example 1:
Input: [
  5
]
Output: 25
Example 2:
Input: [
  10
]
Output: 100`);
      });

      it('should handle hint with only documentation', () => {
        const hint: Hint = {
          doc: 'This is a documentation-only hint',
        };

        const result = generateSchemaInfoForHint('docOnly', hint);

        expectOutput(result).toEqual('This is a documentation-only hint');
      });

      it('should handle complex nested schemas', () => {
        const hint: Hint = {
          returns: z.object({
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
          examples: [{ args: [{ name: 'test', age: 30 }], returns: { success: true } }],
        };

        const result = generateSchemaInfoForHint('updateUser', hint);

        expectOutput(result).toEqual(`Returns: An object with these properties:
- **user**: object
- **settings**: array of strings
Examples:
Example 1:
Input: [
  {
    "name": "test",
    "age": 30
  }
]
Output: {
  "success": true
}`);
      });

      it('should integrate schema, documentation and examples correctly', () => {
        const hint: Hint = {
          args: z.object({
            query: z.string().min(1).describe('Search query'),
          }),
          returns: z.object({
            results: z.array(z.string())
          }),
          doc: 'Search for content',
          examples: [
            { args: ['javascript'], returns: { results: ['JS tutorial', 'JS reference'] } },
          ],
        };

        const result = generateSchemaInfoForHint('search', hint);

        expectOutput(result).toEqual(`Search for content
Parameters:
- query (required): string (Search query) [min: 1]
Returns: An object with these properties:
- **results**: array of strings
Examples:
Example 1:
Input: [
  "javascript"
]
Output: {
  "results": [
    "JS tutorial",
    "JS reference"
  ]
}`);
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

      const expectedFormat = `### Example

<input>
- "test"
</input>

<output>
${JSON.stringify(exampleObject, null, 2)}
</output>`;

      expect(formatExampleInNaturalLanguage('testFunction', example)).toBe(expectedFormat);
    });

    it('should format examples with multiple arguments correctly', () => {
      const exampleObject = { profile: { name: 'name', age: 25 } };
      const example: Example = {
        args: ['name', 25],
        returns: exampleObject,
      };

      const expectedFormat = `### Example

<input>
- "name"
- 25
</input>

<output>
${JSON.stringify(exampleObject, null, 2)}
</output>`;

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

      const expectedFormat = `### Example

<input>
- ${JSON.stringify({ page: 1, limit: 2 })}
</input>

<output>
${JSON.stringify(complexReturn, null, 2)}
</output>`;

      expect(formatExampleInNaturalLanguage('getItems', example)).toBe(expectedFormat);
    });
  });
});

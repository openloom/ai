import { describe, it, expect } from 'vitest';

import type { PropertyInfo } from './prompt-structure.ts';
import {
  DescriptionSection,
  ExamplesSection,
  PropertiesSection,
  PromptStructure,
  SchemaFormatSection,
  extractPropertyInfo,
} from './prompt-structure.ts';
import type { Example } from './types.ts';

describe('Prompt Structure', () => {
  describe('Description Section', () => {
    it('renders a description section correctly', () => {
      const section = DescriptionSection.create('This is a test description');
      expect(section.type).toBe('description');
      expect(section.content).toBe('This is a test description');

      const rendered = section.render();
      expect(rendered).toBe('Description: This is a test description\n\n');
    });
  });

  describe('Schema Format Section', () => {
    it('renders a schema format section with type only', () => {
      const section = SchemaFormatSection.create('object');
      expect(section.type).toBe('schemaFormat');
      expect(section.typeDescription).toBe('object');
      expect(section.constraints).toBeUndefined();

      const rendered = section.render();
      expect(rendered).toContain('Expected response format');
      expect(rendered).toContain('- object');
    });

    it('renders a schema format section with single constraint', () => {
      const section = SchemaFormatSection.create('string', ['min: 5']);

      const rendered = section.render();
      expect(rendered).toContain('- string with min: 5');
    });

    it('renders a schema format section with multiple constraints', () => {
      const section = SchemaFormatSection.create('number', ['min: 0', 'max: 10', 'multiple of: 2']);

      const rendered = section.render();
      expect(rendered).toContain('with the following constraints:');
      expect(rendered).toContain('- min: 0');
      expect(rendered).toContain('- max: 10');
      expect(rendered).toContain('- multiple of: 2');
    });
  });

  describe('Properties Section', () => {
    it('renders an empty properties section', () => {
      const section = PropertiesSection.create([]);

      const rendered = section.render();
      expect(rendered).toBe('');
    });

    it('renders a properties section with a single property', () => {
      const property: PropertyInfo = {
        name: 'testProp',
        type: 'string',
        description: 'A test property',
        constraints: ['min: 5'],
        required: true,
      };

      const section = PropertiesSection.create([property]);

      const rendered = section.render();
      expect(rendered).toContain('Properties');
      expect(rendered).toContain('* **testProp**: string');
      expect(rendered).toContain('A test property');
      expect(rendered).toContain('Constraints:');
      expect(rendered).toContain('- min: 5');
    });

    it('renders a properties section with multiple properties', () => {
      const property1: PropertyInfo = {
        name: 'optionalProp',
        type: 'string',
        description: 'An optional property',
        constraints: [],
        required: false,
      };

      const property2: PropertyInfo = {
        name: 'requiredProp',
        type: 'number',
        description: 'A required property',
        constraints: ['min: 0', 'max: 100'],
        required: true,
      };

      const section = PropertiesSection.create([property1, property2]);

      const rendered = section.render();
      // Required property should come first
      const requiredIndex = rendered.indexOf('requiredProp');
      const optionalIndex = rendered.indexOf('optionalProp');
      expect(requiredIndex).toBeLessThan(optionalIndex);

      // Should contain property details
      expect(rendered).toContain('* **requiredProp**: number');
      expect(rendered).toContain('A required property');
      expect(rendered).toContain('Constraints:');
      expect(rendered).toContain('- min: 0');
      expect(rendered).toContain('- max: 100');

      expect(rendered).toContain('**optionalProp**: string');
      expect(rendered).toContain('An optional property');

      // Should include a legend
      expect(rendered).toContain('* indicates required properties');
    });
  });

  describe('Examples Section', () => {
    it('renders examples section', () => {
      const examples: Example[] = [
        {
          args: ['test input'],
          returns: { result: 'test output' },
        },
      ];

      const section = ExamplesSection.create('test', examples);

      const rendered = section.render();
      expect(rendered).toContain('Example');
      expect(rendered).toContain('test input');
      expect(rendered).toContain('test output');
    });
  });

  describe('Property Info Extraction', () => {
    it('extracts property info from a schema', () => {
      const schema = {
        type: 'string',
        description: 'A test string',
        minLength: 5,
        maxLength: 10,
      } as const;

      const info = extractPropertyInfo('testProp', schema, true);

      expect(info.name).toBe('testProp');
      expect(info.type).toBe('string');
      expect(info.description).toBe('A test string');
      expect(info.required).toBe(true);
      expect(info.constraints).toContain('min: 5');
      expect(info.constraints).toContain('max: 10');
    });

    it('handles non-object schemas safely', () => {
      // @ts-expect-error Testing with invalid schema
      const info = extractPropertyInfo('testProp', null, false);

      expect(info.name).toBe('testProp');
      expect(info.type).toBe('unknown');
      expect(info.description).toBeUndefined();
      expect(info.required).toBe(false);
      expect(info.constraints).toEqual([]);
    });
  });

  describe('Prompt Structure Integration', () => {
    it('creates and renders a complete prompt structure', () => {
      const description = DescriptionSection.create('Test function');
      const format = SchemaFormatSection.create('object', ['required']);
      const property: PropertyInfo = {
        name: 'testProp',
        type: 'string',
        description: 'A test property',
        constraints: ['min: 5'],
        required: true,
      };
      const properties = PropertiesSection.create([property]);

      const structure = PromptStructure.create([description, format, properties]);

      // Render directly
      const rendered = structure.render();

      // Should contain all sections in the correct order
      expect(rendered).toContain('Test function');
      expect(rendered.indexOf('Test function')).toBeLessThan(
        rendered.indexOf('Expected response format'),
      );
      expect(rendered.indexOf('Expected response format')).toBeLessThan(
        rendered.indexOf('Properties'),
      );
    });
  });
});

import { describe, it, expect } from 'vitest';

import {
  DescriptionSection,
  ExamplesSection,
  PropertiesSection,
  PromptStructure,
  SchemaFormatSection,
  extractPropertyInfo,
} from './prompt-structure.ts';
import { expectOutput, fixtures } from './test-utils.ts';
import type { Example } from './types.ts';

describe('Prompt Structure', () => {
  describe('Description Section', () => {
    it('renders a description section correctly', () => {
      const section = DescriptionSection.create('This is a test description');
      expect(section.type).toBe('description');
      expect(section.content).toBe('This is a test description');

      const rendered = section.render();
      expectOutput(rendered).toEqual(`Description: This is a test description

`);
    });
  });

  describe('Schema Format Section', () => {
    it('renders a schema format section with type only', () => {
      const section = SchemaFormatSection.create('object');
      expect(section.type).toBe('schemaFormat');
      expect(section.typeDescription).toBe('object');
      expect(section.constraints).toBeUndefined();

      const rendered = section.render();
      expectOutput(rendered).toEqual('### object');
    });

    it('renders a schema format section with single constraint', () => {
      const section = SchemaFormatSection.create('string', ['min: 5']);

      const rendered = section.render();
      expectOutput(rendered).toEqual('### string [min: 5]');
    });

    it('renders a schema format section with multiple constraints', () => {
      const section = SchemaFormatSection.create('number', ['min: 0', 'max: 10', 'multiple of: 2']);

      const rendered = section.render();
      expectOutput(rendered).toEqual('### number [min: 0, max: 10, multiple of: 2]');
    });
  });

  describe('Properties Section', () => {
    it('renders an empty properties section', () => {
      const section = PropertiesSection.create([]);

      const rendered = section.render();
      expectOutput(rendered).toEqual('');
    });

    it('renders a properties section with a single property', () => {
      const section = PropertiesSection.create([fixtures.sampleProperty]);

      const rendered = section.render();
      expectOutput(rendered).toEqual(`

### Properties

- **testProp**: string (A test property) [min: 5]`);
    });

    it('renders a properties section with multiple properties (required first)', () => {
      const section = PropertiesSection.create(fixtures.multipleProperties);

      const rendered = section.render();
      expectOutput(rendered).toEqual(`

### Properties

- **requiredProp**: number (A required property) [min: 0, max: 100]
- **optionalProp**: string (An optional property)`);
    });
  });

  describe('Examples Section', () => {
    it('renders single example section', () => {
      const examples: Example[] = [fixtures.sampleExample];
      const section = ExamplesSection.create('testFunction', examples);

      const rendered = section.render();
      expectOutput(rendered).toEqual(`

## Example

### Example

<input>
- "test input"
</input>

<output>
{
  "result": "test output"
}
</output>`);
    });

    it('renders multiple examples section', () => {
      const examples: Example[] = [
        fixtures.sampleExample,
        { args: ['second input'], returns: { result: 'second output' } },
      ];
      const section = ExamplesSection.create('testFunction', examples);

      const rendered = section.render();
      expectOutput(rendered).toEqual(`

## Examples

### Example

<input>
- "test input"
</input>

<output>
{
  "result": "test output"
}
</output>

### Example

<input>
- "second input"
</input>

<output>
{
  "result": "second output"
}
</output>`);
    });
  });

  describe('Property Info Extraction', () => {
    it('extracts property info from a valid schema', () => {
      const schema = {
        type: 'string',
        description: 'A test string',
        minLength: 5,
        maxLength: 10,
      } as const;

      const info = extractPropertyInfo('testProp', schema, true);

      expect(info).toEqual({
        name: 'testProp',
        type: 'string',
        description: 'A test string',
        constraints: ['min: 5', 'max: 10'],
        required: true,
        example: undefined,
      });
    });

    it('handles invalid schemas gracefully', () => {
      // @ts-expect-error Testing with invalid schema
      const info = extractPropertyInfo('testProp', null, false);

      expect(info).toEqual({
        name: 'testProp',
        type: 'unknown',
        description: undefined,
        constraints: [],
        required: false,
        example: undefined,
      });
    });
  });

  describe('Prompt Structure Integration', () => {
    it('creates and renders a complete prompt structure', () => {
      const description = DescriptionSection.create('Test function');
      const format = SchemaFormatSection.create('object', ['required']);
      const properties = PropertiesSection.create([fixtures.sampleProperty]);

      const structure = PromptStructure.create([description, format, properties]);

      const rendered = structure.render();
      expectOutput(rendered).toEqual(`Description: Test function

### object [required]

### Properties

- **testProp**: string (A test property) [min: 5]`);
    });

    it('renders sections in the order they are provided', () => {
      const sections = [
        SchemaFormatSection.create('string'),
        DescriptionSection.create('A description'),
        PropertiesSection.create([]),
      ];

      const structure = PromptStructure.create(sections);
      const rendered = structure.render();

      expectOutput(rendered).toEqual(`### stringDescription: A description

`);
    });
  });
});

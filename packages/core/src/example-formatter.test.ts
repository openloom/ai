import type { JSONValue } from 'ai';
import { describe, it, expect } from 'vitest';

import { formatExampleInNaturalLanguage } from './schema-description.ts';
import type { Example } from './types.ts';

describe('Example Formatting', () => {
  it('should format string examples in natural language', () => {
    const example: Example = {
      args: ['Tell me a joke'],
      returns: 'Why did the chicken cross the road?',
    };

    const formatted = formatExampleInNaturalLanguage('generateText', example);

    expect(formatted).toContain('When called with generateText("Tell me a joke")');
    expect(formatted).toContain('"Why did the chicken cross the road?"');
  });

  it('should format number examples correctly', () => {
    const example: Example = {
      args: ['Calculate 2+2'],
      returns: 4,
    };

    const formatted = formatExampleInNaturalLanguage('calculate', example);

    expect(formatted).toContain('When called with calculate("Calculate 2+2")');
    expect(formatted).toContain('4');
  });

  it('should format object examples with proper JSON formatting', () => {
    const example: Example = {
      args: ['Create a note'],
      returns: {
        title: 'Test Note',
        tags: ['test', 'example'],
      },
    };

    const formatted = formatExampleInNaturalLanguage('createNote', example);

    expect(formatted).toContain('When called with createNote("Create a note")');
    expect(formatted).toContain('"title": "Test Note"');
    expect(formatted).toContain('"tags": [');
    expect(formatted).toContain('"test"');
    expect(formatted).toContain('"example"');
  });

  it('should handle complex args correctly', () => {
    const example: Example = {
      args: [{ complex: 'object', with: [1, 2, 3] }, null, 42],
      returns: 'Complex result',
    };

    const formatted = formatExampleInNaturalLanguage('complexFunc', example);

    expect(formatted).toContain(
      'When called with complexFunc({"complex":"object","with":[1,2,3]}, null, 42)',
    );
    expect(formatted).toContain('"Complex result"');
  });

  it('should handle circular references gracefully', () => {
    // Create an object with circular reference
    const circular: Record<string, JSONValue> = { name: 'Circular' };
    circular['self'] = circular;

    const example: Example = {
      args: [circular],
      returns: 'Handled circular reference',
    };

    const formatted = formatExampleInNaturalLanguage('circularFunc', example);

    // Should handle the circular reference without crashing
    expect(formatted).toContain('[complex object]');
    expect(formatted).toContain('"Handled circular reference"');
  });
});

// Create a separate test suite for schema descriptions
describe('Schema Description', () => {
  it('should describe schema constraints appropriately', () => {
    // For now, we're testing what the output should be in natural language
    // For a real test, we'd need to implement our own simplified version of
    // the schema description logic similar to what we did with example formatting
    // This would test the output of the schema description function
    // and verify that constraints appear in the property list
    // A real implementation would look something like:
    // const description = describeSchema(z.object({...}));
    // expect(description).toContain('min: 3');
  });
});

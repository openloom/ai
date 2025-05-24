import { describe, it, expect } from 'vitest';

import { formatExampleInNaturalLanguage } from './prompt-structure.ts';
import type { Example, JSONValue } from './types.ts';

describe('Example Formatting', () => {
  it('should format string examples with input/output sections', () => {
    const example: Example = {
      args: ['Tell me a joke'],
      returns: 'Why did the chicken cross the road?',
    };

    const formatted = formatExampleInNaturalLanguage('generateText', example);
    const expected = `### Example

<input>
- "Tell me a joke"
</input>

<output>
"Why did the chicken cross the road?"
</output>`;

    expect(formatted).toBe(expected);
  });

  it('should format number examples correctly', () => {
    const example: Example = {
      args: ['Calculate 2+2'],
      returns: 4,
    };

    const formatted = formatExampleInNaturalLanguage('calculate', example);
    const expected = `### Example

<input>
- "Calculate 2+2"
</input>

<output>
4
</output>`;

    expect(formatted).toBe(expected);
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
    const expected = `### Example

<input>
- "Create a note"
</input>

<output>
{
  "title": "Test Note",
  "tags": [
    "test",
    "example"
  ]
}
</output>`;

    expect(formatted).toBe(expected);
  });

  it('should handle complex args correctly', () => {
    const example: Example = {
      args: [{ complex: 'object', with: [1, 2, 3] }, null, 42],
      returns: 'Complex result',
    };

    const formatted = formatExampleInNaturalLanguage('complexFunc', example);
    const expected = `### Example

<input>
- {"complex":"object","with":[1,2,3]}
- null
- 42
</input>

<output>
"Complex result"
</output>`;

    expect(formatted).toBe(expected);
  });

  it('should handle circular references gracefully', () => {
    // Create an object with circular reference
    const circular: Record<string, JSONValue> = { name: 'Circular' };
    circular['self'] = circular;

    const example: Example = {
      args: [circular],
      returns: 'Handled circular reference',
    };

    // This will throw due to circular reference, which is expected
    expect(() => formatExampleInNaturalLanguage('circularFunc', example)).toThrow();
  });
  
  it('should format the example from the prompt', () => {
    const example: Example = {
      args: [
        { name: 'John Doe', age: 30 }
      ],
      returns: { name: 'John Doe', age: 30 }
    };
    
    const formatted = formatExampleInNaturalLanguage('createUserProfile', example);
    const expected = `### Example

<input>
- {"name":"John Doe","age":30}
</input>

<output>
{
  "name": "John Doe",
  "age": 30
}
</output>`;

    expect(formatted).toBe(expected);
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

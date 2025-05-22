# OpenLoom Core

OpenLoom Core provides a secure, sandboxed runtime for executing JavaScript code with LLM-powered placeholder functions.

## Features

- **Secure Sandboxing**: All code execution happens in a QuickJS VM for security isolation
- **Placeholder Functions**: Define LLM-powered functions with rich metadata
- **Type-Safe API**: Fully TypeScript-compatible with comprehensive type definitions
- **Performance**: Lightweight and efficient execution of sandboxed code

## Installation

```bash
npm install @openloom/core
# or
pnpm add @openloom/core
# or
yarn add @openloom/core
```

## Quick Start

```typescript
import { runScript, placeholder, z } from '@openloom/core';

// Define a placeholder function with metadata
const generateHaiku = placeholder('generateHaiku', {
  doc: 'Generate a haiku about the provided topic',
  schema: z.object({
    title: z.string().describe('The title of the haiku'),
    lines: z.tuple([z.string(), z.string(), z.string()]).describe('The three lines of the haiku')
  }),
  examples: [
    {
      args: ['programming'],
      returns: {
        title: 'Digital Creation',
        lines: [
          'Fingers on keyboard',
          'Logic flows through my mind now',
          'Bugs appear, then gone'
        ]
      }
    }
  ]
});

// Execute code in the QuickJS sandbox
const result = await runScript(
  `
    const haiku = $placeholder('generateHaiku', 'nature');
    return [haiku.title, ...haiku.lines].join('\n');
  `,
  {}, // context variables
  {
    placeholders: {
      generateHaiku: {
        doc: 'Generate a haiku about the provided topic',
        schema: z.object({
          title: z.string(),
          lines: z.tuple([z.string(), z.string(), z.string()])
        }),
        examples: [/* examples */]
      }
    }
  }
);

console.log(result);
// Output:
// Nature's Symphony
// Gentle leaves dancing
// Stream whispers ancient secrets
// Birds sing harmony
```

## API Reference

### `runScript(code, contextValues, options)`

Executes JavaScript code in a secure QuickJS sandbox.

- **code**: `string` - JavaScript code to execute
- **contextValues**: `Record<string, JsonValue>` - Values to inject into the sandbox
- **options**: `object` - Configuration options
  - **placeholders**: `Record<string, Hint>` - Placeholder definitions
  - **debug**: `boolean` - Enable debug logging
  - **model**: `string` - LLM model to use
  - **temperature**: `number` - Temperature for LLM generation
  - **maxTokens**: `number` - Maximum tokens for LLM response

### `placeholder(name, hint)`

Registers a placeholder function with metadata.

- **name**: `string` - Name of the placeholder
- **hint**: `Hint` - Metadata to guide the LLM
  - **doc**: `string` - Description of the placeholder
  - **schema**: `ZodType` - Schema for validating LLM responses
  - **examples**: `Array<{args: unknown[], returns: T}>` - Examples of inputs and outputs

## Security Considerations

OpenLoom Core strictly sandboxes all code execution in QuickJS. This ensures:

1. No access to the host Node.js environment
2. No filesystem access
3. No network access
4. Isolation from any sensitive data

All dynamic code execution happens exclusively within the QuickJS VM environment, not in the native JavaScript context.

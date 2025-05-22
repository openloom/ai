# OpenLoom Runtime Architecture

This document outlines the simplified runtime architecture for executing JavaScript code with LLM-powered placeholders in a secure sandbox.

## Core Principles

1. **Security First**: All dynamic code execution must occur within a QuickJS VM sandbox, never in the native JavaScript environment
2. **Simplicity**: Provide a clean, focused API that's easy to understand and use
3. **Type Safety**: Maintain strong TypeScript typing throughout the codebase
4. **Performance**: Optimize for efficient execution and minimal overhead

## Runtime Components

### Simple Runtime

The core of the system is the `Runtime` class which provides a secure sandbox for executing JavaScript code with LLM-powered placeholders.

```typescript
class Runtime {
  // Private state
  #scope: Scope;
  #runtime: QuickJSRuntime;
  #vm: QuickJSContext;
  #options: CompleteOptions;
  #placeholders: Record<string, Placeholder>;

  constructor(global: GlobalOptions, options: CompleteOptions = {}) {
    // Initialize the QuickJS runtime and context
    // Register placeholder function
    // Set up context variables
  }

  async evalCode(code: string): Promise<unknown> {
    // Execute code in the QuickJS context
    // Handle placeholder calls and convert results
  }

  dispose() {
    // Clean up resources
  }
}
```

### Placeholder Integration

Placeholders are registered with the runtime and made available to code executing in the QuickJS sandbox:

1. **Registration**: Placeholders are provided to the runtime with their metadata (hints)
2. **Execution**: Code running in the sandbox can access placeholders via the `$placeholder` function
3. **Resolution**: When a placeholder is called, the runtime:
   - Extracts arguments from the QuickJS environment
   - Calls the LLM with the placeholder metadata and arguments
   - Returns the result to the QuickJS environment

```typescript
// Example call from within the sandbox
const result = $placeholder('generateHaiku', 'nature');
```

### Value Marshaling

QuickJS and JavaScript values are converted back and forth:

1. **JavaScript → QuickJS**:
   - Primitive values are directly converted
   - Complex objects are serialized via JSON
   - Promises are handled specially to maintain async flow

2. **QuickJS → JavaScript**:
   - Results from QuickJS execution are unwrapped and converted back to JavaScript values

## Security Model

The security model relies on QuickJS as a sandbox with the following properties:

1. **Isolation**: Code executed in QuickJS cannot access the host environment
2. **No I/O**: No access to file system, network, or other system resources
3. **Memory Safety**: QuickJS provides memory isolation and safety guarantees
4. **Resource Limits**: CPU and memory usage can be constrained

## API Surface

The external API is intentionally minimal:

```typescript
// Execute code in the QuickJS sandbox
async function runScript<T>(
  code: string,
  contextValues?: Record<string, JsonValue>,
  options?: CompleteOptions
): Promise<T>;

// Register a placeholder with metadata
function placeholder<T>(
  name: string, 
  hint: Hint<T> = {}
): PlaceholderFunction<T>;
```

## Future Directions

1. **WebAssembly Support**: Enable running in browser environments
2. **Enhanced Debugging**: Provide better debugging tools and error reporting
3. **Streaming Responses**: Support streaming LLM responses for better UX
4. **Advanced Sandboxing**: Further improve security and isolation guarantees

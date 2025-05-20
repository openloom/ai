/**
 * Template Literal API for Chain of Code
 * 
 * This provides a more ergonomic interface for executing JavaScript with LLM placeholders
 * using template literals instead of string arguments.
 */

import { runQuickJsModule } from './runtime.ts';
import type { RunOptions } from './types.ts';

/**
 * Options for the loom template literal function
 */
export interface LoomOptions extends RunOptions {
  /**
   * Array of placeholder functions to make available in the executed code
   * 
   * These functions should have meaningful names as those names will be used
   * in the QuickJS environment to register the placeholders.
   */
  placeholders?: (string | ((...args: unknown[]) => unknown))[];
  
  /**
   * Context values to make available in the executed code
   */
  context?: Record<string, unknown>;
}

/**
 * The loom template literal function allows for executing JavaScript with LLM placeholders
 * using a template literal syntax.
 * 
 * @example
 * ```ts
 * const result = await loom({ placeholders: [generateText] })`
 *   const prompt = 'Write a poem about coding';
 *   return generateText(prompt);
 * `;
 * ```
 * 
 * @param options Configuration options including placeholders and context
 * @returns A template literal tag function that executes the provided code
 */
export function loom(options: LoomOptions = {}) {
  return async function loomTemplateTag(
    strings: TemplateStringsArray,
    ...values: unknown[]
  ): Promise<unknown> {
    // This is just a template literal tag function that builds a code string
    // and passes it to runQuickJsModule for secure sandboxed execution
    
    // Combine the template strings and values into a single code string
    const codeLines: string[] = [];
    
    for (let i = 0; i < strings.length; i++) {
      // Add each string segment
      const segment = strings[i] ?? '';
      if (segment.trim()) {
        codeLines.push(segment);
      }
      
      // Add each interpolated value
      if (i < values.length) {
        codeLines.push(stringifyValue(values[i]));
      }
    }
    
    // Build placeholder registration code
    // We need to ensure placeholders are properly registered for QuickJS to intercept them
    const placeholderLines: string[] = [];
    
    if (options.placeholders && options.placeholders.length > 0) {
      // First add the import all placeholders will use
      placeholderLines.push('// Register placeholder functions');
      
      for (const placeholder of options.placeholders) {
        let name = '';
        
        if (typeof placeholder === 'function' && placeholder.name) {
          name = placeholder.name;
        } else if (typeof placeholder === 'string') {
          name = placeholder;
        } else {
          continue; // Skip invalid placeholders
        }
        
        // Make the placeholder registration match the runtime's expected format
        // This creates a function that will be recognized by the QuickJS interceptor
        placeholderLines.push(`const ${name} = placeholder('${name}');`);
      }
    }
    
    // Build context initialization code
    const contextLines: string[] = [];
    
    if (options.context) {
      for (const [key, value] of Object.entries(options.context)) {
        contextLines.push(`const ${key} = ${stringifyValue(value)};`);
      }
    }
    
    // Construct the final code that will run in QuickJS
    // The structure here is critical for ensuring placeholder calls work properly
    const finalCode = [
      '// === Placeholder declarations ===',
      ...placeholderLines,
      '',
      '// === Context variables ===',
      ...contextLines,
      '',
      '// === User code (simple expression to evaluate) ===',
      // We use a simple expression structure rather than an IIFE to avoid issues with promises
      // and to better match how QuickJS handles results
      ...codeLines
    ].join('\n');
    
    // Run the code in the QuickJS sandbox
    // This maintains security by isolating the code execution
    try {
      return await runQuickJsModule(finalCode, options);
    } catch (error) {
      // Provide a clearer error message
      if (error instanceof Error) {
        error.message = `Error in template execution: ${error.message}`;
      }
      throw error;
    }
  };
}

/**
 * Helper function to safely stringify JavaScript values for code insertion
 */
function stringifyValue(value: unknown): string {
  if (value === undefined) {
    return 'undefined';
  }
  
  if (value === null) {
    return 'null';
  }
  
  if (typeof value === 'function') {
    return value.toString();
  }
  
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      // If the object can't be stringified (e.g., circular references),
      // return a placeholder object
      return '{}';
    }
  }
  
  if (typeof value === 'string') {
    // Properly escape the string for JavaScript
    return JSON.stringify(value);
  }
  
  // For other primitive types (number, boolean), convert to string
  if (typeof value === 'symbol') {
    return String(value.description);
  }
  
  // Use toString for all other types
  return String(value);
}

/**
 * Async variant of the loom template literal function that automatically awaits the result
 */
export function loomAsync(options: LoomOptions = {}) {
  const loomFn = loom(options);
  return async function loomAsyncTemplateTag(
    strings: TemplateStringsArray,
    ...values: unknown[]
  ): Promise<unknown> {
    const result = await loomFn(strings, ...values);
    return result;
  };
}

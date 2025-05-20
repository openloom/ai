/**
 * Script Runner API for Chain of Code
 * 
 * This provides an alternative approach for executing JavaScript with LLM placeholders
 * using a more ergonomic template literal-style pattern, while still leveraging
 * the security benefits of QuickJS for sandboxed execution.
 */

import { runQuickJsModule } from './runtime.ts';
import type { CompleteOptions } from './types.ts';

/**
 * Options for the runScript function
 */
export interface ScriptRunnerOptions extends CompleteOptions {
  /**
   * Debug mode for extra logging
   */
  debug?: boolean;
}

/**
 * Placeholder function signature - represents any placeholder function
 */
type PlaceholderFn = (...args: unknown[]) => Promise<unknown>;

/**
 * Context for script execution
 */
interface ScriptContext {
  /**
   * Map of placeholder functions by name
   */
  placeholders: Record<string, PlaceholderFn>;
  
  /**
   * Extra context variables available in the script
   */
  context: Record<string, unknown>;
}

/**
 * The script template literal function for executing LLM placeholders
 * 
 * @example
 * ```ts
 * const result = await script({
 *   placeholders: { generateText, answerQuestion },
 *   context: { items: ['a', 'b', 'c'] }
 * })`
 *   // Your code here
 *   const response = await generateText("Write about coding");
 *   return response;
 * `;
 * ```
 */
export function script(options: {
  placeholders?: Record<string, PlaceholderFn> | PlaceholderFn[];
  context?: Record<string, unknown>;
  debug?: boolean;
} = {}) {
  // Create a script context with placeholders and other context variables
  const context: ScriptContext = {
    placeholders: {},
    context: options.context ?? {},
  };
  
  // Process placeholders
  if (options.placeholders) {
    if (Array.isArray(options.placeholders)) {
      // Handle array of functions
      for (const fn of options.placeholders) {
        if (typeof fn === 'function' && fn.name) {
          context.placeholders[fn.name] = fn;
        }
      }
    } else {
      // Handle record of named functions
      context.placeholders = { ...options.placeholders };
    }
  }
  
  // Return a template tag function
  return async function scriptTag(
    strings: TemplateStringsArray,
    ...values: unknown[]
  ): Promise<unknown> {
    // Combine the template strings and values into a single code string
    let code = '';
    for (let i = 0; i < strings.length; i++) {
      code += strings[i] ?? '';
      if (i < values.length) {
        // We need to properly stringify the values to insert them in the code
        code += stringifyValue(values[i]);
      }
    }
    
    if (options.debug) {
      process.stderr.write(`Executing script:\n${code}\n`);
    }
    
    // Prepare the code for execution in QuickJS
    try {
      // Build placeholder registration code
      let placeholderRegistrations = '';
      for (const name of Object.keys(context.placeholders)) {
        placeholderRegistrations += `const ${name} = placeholder('${name}');\n`;
      }
      
      // Build context variables code
      let contextVariables = '';
      for (const [key, value] of Object.entries(context.context)) {
        contextVariables += `const ${key} = ${JSON.stringify(value)};\n`;
      }
      
      // Create a simplified approach for the QuickJS sandbox to avoid memory management issues
      // This approach is more similar to the template-api implementation which works reliably
      
      // For the placeholder registrations, we use a simpler format
      const finalCode = [
        '// === Placeholder registrations ===',
        placeholderRegistrations,
        '',
        '// === Context variables ===',
        contextVariables,
        '',
        '// === User code (to execute) ===',
        // Put the user's code directly in the global scope instead of wrapping it
        // in a function to avoid issues with promises and return statements
        code
      ].join('\n');
      
      if (options.debug) {
        process.stderr.write(`Executing script in QuickJS sandbox:\n${finalCode}\n`);
      }
      
      // Execute the code in QuickJS sandbox for security
      // Using QuickJS for sandbox execution is a critical security requirement
      // Create a runtime options object with only the properties we need
      // Use a Record to make TypeScript happy with dynamic property assignment
      const runtimeOptions: Record<string, unknown> = {
        // Convert debug to a boolean to avoid type issues
        debug: options.debug === true
      };
      
      // Only include LLM-specific options if they exist
      if ('model' in options && typeof options.model === 'string') {
        runtimeOptions['model'] = options.model;
      }
      
      if ('temperature' in options && typeof options.temperature === 'number') {
        runtimeOptions['temperature'] = options.temperature;
      }
      
      if ('maxTokens' in options && typeof options.maxTokens === 'number') {
        runtimeOptions['maxTokens'] = options.maxTokens;
      }
      
      // Execute the code in the QuickJS sandbox
      const result = await runQuickJsModule(finalCode, runtimeOptions);
      
      return result;
    } catch (error: unknown) {
      console.error('Error executing script:', error);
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
      // If the object can't be stringified, return a placeholder
      return '[complex object]';
    }
  }
  
  if (typeof value === 'string') {
    // Properly escape the string
    return JSON.stringify(value);
  }
  
  if (typeof value === 'symbol') {
    return String(value.description);
  }
  
  // For number, boolean or other primitives
  if (typeof value !== 'object' || value === null) {
    return String(value);
  }
  
  // We've already handled objects above with JSON.stringify,
  // but if we reach here it means the object couldn't be stringified properly
  return '[complex object]';
}

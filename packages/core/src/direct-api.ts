import type { z } from 'zod';

import { callLLM } from './llm.ts';
import { placeholder as createPlaceholder, getPlaceholder } from './placeholder.ts';
import type { Hint, CompleteOptions } from './types.ts';

/**
 * A direct API for calling LLM functions without using QuickJS
 *
 * This provides a more natural way to use placeholders directly in TypeScript
 * without requiring the QuickJS runtime.
 */

/**
 * Create a direct callable function from a placeholder
 *
 * @param name The name of the placeholder to create a direct function for
 * @returns A function that directly calls the LLM with the placeholder
 */
export function createDirectFunction<T>(name: string): (...args: unknown[]) => Promise<T> {
  return async (...args: unknown[]): Promise<T> => {
    // Get the placeholder definition
    const placeholderDef = getPlaceholder<T>(name);
    if (!placeholderDef) {
      throw new Error(`Placeholder '${name}' not found. Make sure to define it first.`);
    }

    // Call the LLM directly with the placeholder's hint and args
    const result = await callLLM<T>(name, args, placeholderDef.hint);
    
    // Process the result based on expected type
    if (placeholderDef.hint.schema) {
      // Check if the expected schema is for a string
      // We do this by testing if the schema accepts a simple string
      const isStringSchema = placeholderDef.hint.schema.safeParse('test_string').success;
      
      // If we're expecting a string but received an object
      if (isStringSchema && typeof result === 'object' && result !== null) {
        // Try to extract a string property from the object
        const commonStringFields = [
          'generated_text', 'content', 'text', 'response', 
          'result', 'summary', 'message', 'value'
        ];
        
        for (const field of commonStringFields) {
          if (field in result && typeof result[field as keyof typeof result] === 'string') {
            return result[field as keyof typeof result] as unknown as T;
          }
        }
        
        // If no string field is found, stringify the whole object
        try {
          return JSON.stringify(result) as unknown as T;
        } catch {
          // Fall back to String() if JSON.stringify fails
          return String(result) as unknown as T;
        }
      }
    }
    
    // If the result is a string that appears to be in JSON format, try to extract it
    if (typeof result === 'string' && result.trim().startsWith('{') && result.trim().endsWith('}')) {
      try {
        const parsed = JSON.parse(result) as Record<string, unknown>;
        
        // Look for common response fields like generated_text, content, etc.
        const commonFields = ['generated_text', 'content', 'text', 'response', 'result', 'summary'];
        for (const field of commonFields) {
          if (field in parsed && typeof parsed[field] === 'string') {
            return parsed[field] as unknown as T;
          }
        }
      } catch {
        // If parsing fails, return the original result
        console.debug(`Failed to parse result as JSON: ${result}`);
      }
    }
    
    return result;
  };
}

/**
 * Create and register a placeholder function that can be called directly
 *
 * This provides a more ergonomic way to define and use placeholders
 * without requiring the QuickJS runtime.
 *
 * @param name Unique name for this placeholder
 * @param hint Metadata to guide the LLM
 * @returns A function that directly calls the LLM with the placeholder
 */
export function direct<T = unknown>(
  name: string,
  hint: Hint<T> = {},
): (...args: unknown[]) => Promise<T> {
  // Register the placeholder (this is just for listing/discovery)
  // The actual placeholder function isn't used here since we call the LLM directly
  const existing = getPlaceholder(name);
  if (!existing) {
    // Only create if it doesn't exist already
    createPlaceholder(name, hint);
  }

  // Return a function that calls the LLM directly
  return createDirectFunction<T>(name);
}

/**
 * Execute a function with the LLM
 *
 * This is a simpler alternative to the direct() function for one-off calls
 * without needing to define a named placeholder first.
 *
 * @param fn A function that describes the task for the LLM
 * @param options Options for the LLM call
 * @returns The result from the LLM
 */
export async function withLLM<T>(
  fn: () => T,
  options: CompleteOptions & {
    schema?: z.ZodType<T>;
    description?: string;
  } = {},
): Promise<T> {
  // Extract the function name and body for context
  const fnString = fn.toString();
  const functionName = fnString.startsWith('function')
    ? fnString.split('(')[0].replace('function', '').trim()
    : 'anonymous';

  // Build the hint object with optional schema and documentation
  const hint: Hint<T> = {};

  if (options.schema) {
    hint.schema = options.schema;
  }

  hint.doc = options.description ?? `Execute the function: ${fnString}`;

  // Call the LLM with the function body as context
  return callLLM<T>(functionName, [], hint, options);
}

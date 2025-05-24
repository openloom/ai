import type { Hint, PlaceholderFunction, RegisteredPlaceholder } from './types.ts';

// Type-safe registry for placeholders
const registry = new Map<string, RegisteredPlaceholder>();

/**
 * Creates a placeholder function that will be resolved by the LLM at runtime
 * @param name Unique name for this placeholder
 * @param hint Metadata to guide the LLM
 * @returns A function that can be called to get a Promise that resolves to the LLM's response
 */
export function placeholder<T = unknown>(name: string, hint: Hint<T> = {}): PlaceholderFunction<T> {
  // Create a function that will be called when the placeholder is invoked
  const fn = (..._args: unknown[]): Promise<T> => {
    // This will be replaced by the QuickJS runtime
    throw new Error(
      `Placeholder '${name}' was called outside of the OpenLoom runtime. ` +
        'Make sure to use runQuickJsModule() to execute code with placeholders.',
    );
  };

  // Create and register the placeholder 
  const placeholderEntry: RegisteredPlaceholder<T> = {
    hint,
    fn,
  };
  registry.set(name, placeholderEntry);

  return fn;
}

/**
 * Lists all registered placeholders
 * @returns Array of registered placeholders with their metadata
 */
export function listPlaceholders(): RegisteredPlaceholder[] {
  return Array.from(registry.values());
}

/**
 * Gets a registered placeholder by name
 * @param name Name of the placeholder to get
 * @returns The registered placeholder or undefined if not found
 */
export function getPlaceholder<T = unknown>(name: string): RegisteredPlaceholder<T> | undefined {
  const item = registry.get(name);
  return item ? (item as unknown as RegisteredPlaceholder<T>) : undefined;
}

// Re-export zod for convenience
export { z } from 'zod/v4';

import type { z } from 'zod';

/**
 * Metadata to guide the LLM in generating a response for a placeholder
 */
export interface Hint<T = unknown> {
  /** Documentation describing what this placeholder does */
  doc?: string;
  
  /** Zod schema for validating the return value */
  schema?: z.ZodType<T>;
  
  /** Example inputs and their expected outputs */
  examples?: {
    /** Example arguments to pass to the placeholder */
    args: unknown[];
    /** Expected return value for these arguments */
    returns: T;
  }[];
}

/**
 * A registered placeholder with its metadata and implementation
 */
export interface RegisteredPlaceholder<T = unknown> {
  /** The name of the placeholder */
  name: string;
  /** Metadata to guide the LLM */
  hint: Hint<T>;
  /** The function that implements the placeholder */
  fn: (...args: unknown[]) => Promise<T>;
}

/**
 * A function that represents a placeholder call
 */
export type PlaceholderFunction<T = unknown> = (...args: unknown[]) => Promise<T>;

/**
 * Options for configuring the QuickJS runtime
 */
export interface QuickJSRuntimeOptions {
  /** Model to use for placeholders */
  model?: string;
  
  /** Temperature for model responses (0-1) */
  temperature?: number;
  
  /** Maximum tokens for model responses */
  maxTokens?: number;
  
  /** Whether to cache model responses (default: true) */
  cacheResponses?: boolean;
}

/**
 * Options for running a module with placeholders
 */
export interface RunOptions extends QuickJSRuntimeOptions {
  /** Additional context to pass to the model */
  context?: Record<string, unknown>;
  
  /** Callback for placeholder calls */
  onPlaceholder?: (name: string, args: unknown[]) => void;
  
  /** Enable debug logging */
  debug?: boolean;
}

/**
 * Options for LLM text generation
 */
export interface CompleteOptions {
  /** Model to use for completion */
  model?: string;
  
  /** Temperature (0-1) controlling randomness */
  temperature?: number;
  
  /** Maximum tokens to generate */
  maxTokens?: number;
  
  /** Enable debug logging for this specific request */
  debug?: boolean;
}

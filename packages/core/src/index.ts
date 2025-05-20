// Core placeholder functionality
export { placeholder, listPlaceholders, getPlaceholder } from './placeholder.ts';
export type { PlaceholderFunction } from './types.ts';

// Runtime execution
export { runQuickJsModule } from './runtime.ts';
export type { QuickJSRuntimeOptions, RunOptions } from './types.ts';

// Direct API (improved ergonomics)
export { direct, withLLM } from './direct-api.ts';

// Template Literal API
export { loom, loomAsync } from './template-api.ts';
export type { LoomOptions } from './template-api.ts';

// Script Runner API (simpler alternative to template API)
export { script } from './script-runner.ts';
export type { ScriptRunnerOptions } from './script-runner.ts';

// Type utilities
export { z } from 'zod';
export type { ZodTypeAny } from 'zod';

// Re-export types for convenience
export type { Hint, RegisteredPlaceholder, CompleteOptions } from './types.ts';

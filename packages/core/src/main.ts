/**
 * Main entry point for the Chain of Code core library
 */

// Re-export main public APIs
export { runScript } from './simple-runtime.ts';
export { callLLM } from './llm.ts';
export type { Hint, Placeholder, Example } from './types.ts';
export { generateSchemaInfoForHint, describeSchema } from './schema-description.ts';
export { formatExampleInNaturalLanguage, PromptStructure, SchemaFormatSection, ExampleSection } from './prompt-structure.ts';

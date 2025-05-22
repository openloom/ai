/**
 * LLM Integration using Ollama Provider
 *
 * This module implements Chain of Code principles for interacting with LLMs,
 * with clear error handling and type safety.
 */

import { generateText } from 'ai';
import { ollama } from 'ollama-ai-provider';

import { generateSchemaInfoForHint } from './schema-description.ts';
import type { Hint } from './types.ts';

// Configuration constants
const DEFAULT_MODEL = process.env['OPENLOOM_MODEL'] ?? 'mistral';
const BASE_URL = process.env['OLLAMA_BASE_URL'] ?? 'http://localhost:11434/v1';

// Log configuration on startup
console.info(`LLM Configuration: Model=${DEFAULT_MODEL}, API=${BASE_URL}`);

/**
 * Options for LLM text generation
 */
export interface CompleteOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  debug?: boolean; // Enable debug logging for this specific request
}

/**
 * Standardized response from LLM completion
 */
interface CompleteResponse {
  text: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

/**
 * Type guard to check if an object has a text property
 */
function hasTextProperty(obj: unknown): obj is { text: string | undefined | null } {
  return obj !== null && typeof obj === 'object' && 'text' in obj;
}

/**
 * Generate text using the LLM
 */
export async function complete(
  prompt: string,
  options: CompleteOptions = {},
): Promise<CompleteResponse> {
  // Extract and apply defaults for options
  const modelId = options.model ?? process.env['OPENLOOM_MODEL'] ?? DEFAULT_MODEL;
  const temperature = options.temperature ?? 0.7;
  const maxTokens = options.maxTokens ?? 2000;

  try {
    // Create the Ollama model
    // @ts-expect-error Ollama provider accepts baseURL but it's not in types
    const model = ollama(modelId, { baseURL: BASE_URL });

    // Call the LLM to generate text
    const rawResult = await generateText({
      model,
      prompt,
      temperature,
      maxTokens,
    });

    // Extract text from result safely
    let resultText = '';

    if (typeof rawResult === 'string') {
      resultText = rawResult;
    } else if (hasTextProperty(rawResult)) {
      resultText = rawResult.text;
    }

    // Log the response if in development mode or debug is enabled
    const shouldLogResponse =
      process.env['NODE_ENV'] === 'development' ||
      process.env['OPENLOOM_DEBUG'] === 'true' ||
      options.debug === true;

    if (shouldLogResponse) {
      const separator = '-'.repeat(80);
      process.stderr.write(`\n${separator}\nRESPONSE:\n${resultText}\n${separator}\n`);
    }

    // Return standardized response
    return {
      text: resultText,
      usage: {
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
      },
    };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`LLM generation error: ${errorMessage}`);
    throw new Error(`Failed to generate text: ${errorMessage}`);
  }
}

/**
 * Call LLM with a structured response format
 */
export async function callLLM<T>(
  name: string,
  args: unknown[],
  hint?: Hint<T>,
  options: CompleteOptions = {},
): Promise<T> {
  // Build the prompt
  const promptParts: string[] = [];

  // Add function-style call format
  let callText = `# Generate ${name}(`;
  args.forEach((arg, i) => {
    callText += JSON.stringify(arg);
    if (i < args.length - 1) callText += ', ';
  });
  callText += ')';
  promptParts.push(callText);

  // Add schema information if available
  if (hint) {
    // Use the schema description utilities to generate schema information for the prompt
    promptParts.push(generateSchemaInfoForHint(name, hint));
  } else {
    promptParts.push('Please return your response in a simple, clean JSON format.');
  }

  // Join all parts with spacing
  const prompt = promptParts.join('\n\n');

  // Log the prompt if in development mode or debug is enabled
  const shouldLogPrompt =
    process.env['NODE_ENV'] === 'development' ||
    process.env['OPENLOOM_DEBUG'] === 'true' ||
    options.debug === true;

  if (shouldLogPrompt) {
    // Create a formatted prompt display with clear separation
    const separator = '='.repeat(80);
    const promptDisplay = [separator, `PROMPT FOR: ${name}`, separator, prompt, separator].join(
      '\n',
    );

    // Use stderr to avoid cluttering stdout for programmatic use
    process.stderr.write(`\n${promptDisplay}\n`);
  }

  // Get completion from the LLM
  const response = await complete(prompt, options);
  const responseText = response.text;

  try {
    // Log raw response text if debug is enabled
    if (options.debug === true) {
      process.stderr.write(
        `\nAttempting to parse raw response: ${responseText.substring(0, 200)}${responseText.length > 200 ? '...' : ''}\n`,
      );
    }

    // Parse JSON response
    const parsedResult = JSON.parse(responseText) as unknown;

    // Apply schema validation if provided
    if (hint?.schema) {
      // First attempt to validate directly
      const directValidation = hint.schema.safeParse(parsedResult);
      if (directValidation.success) {
        return directValidation.data;
      }

      // If that fails and the result is an object, try various common properties
      // that the LLM might have returned
      if (parsedResult !== null && typeof parsedResult === 'object') {
        // First check for the 'returns' field which is the standard format we're prompting for
        if ('returns' in parsedResult) {
          // We can safely use dot notation after checking with 'in' operator
          const parsedWithReturns = parsedResult as { returns: unknown };
          const returnsValue = parsedWithReturns.returns;
          const returnsValidation = hint.schema.safeParse(returnsValue);

          if (returnsValidation.success) {
            return returnsValidation.data;
          } else if (options.debug === true) {
            // Log validation errors for debugging
            // In Zod v4, the error structure is a bit different
            const errorMessage = returnsValidation.error.message;
            process.stderr.write(
              `Schema validation failed for placeholder '${name}', using raw result\nValidation error: ${errorMessage}\n`,
            );
          }
        }

        // Common response patterns to check as fallbacks
        const commonProperties = [
          'result',
          'answer',
          'response',
          'text',
          'output',
          'content',
          'value',
          'summary',
          'message',
          'data',
        ];

        for (const prop of commonProperties) {
          // Skip if property doesn't exist
          if (!(prop in parsedResult) || prop === 'returns') continue; // Skip 'returns' as we already checked it

          // Since we already verified the property exists, we can safely assume
          // this is an object with string keys. We need to use type assertion here
          // since TypeScript can't infer that from our existence check alone.
          const parsedWithProp = parsedResult as Record<string, unknown>;
          const propValue = parsedWithProp[prop];
          const propValidation = hint.schema.safeParse(propValue);

          if (propValidation.success) {
            return propValidation.data;
          }
        }
      }

      // If we're expecting a string and got an object, try to JSON.stringify it
      const isStringSchema = hint.schema.safeParse('test_string').success;
      if (isStringSchema && typeof parsedResult === 'object') {
        try {
          const stringified = JSON.stringify(parsedResult);
          const stringValidation = hint.schema.safeParse(stringified);
          if (stringValidation.success) {
            return stringValidation.data;
          }
        } catch {
          // Ignore stringify errors
        }
      }

      // Finally, try a more permissive approach if our validation efforts have failed
      // Log a warning so the developer knows validation failed
      console.warn(`Schema validation failed for placeholder '${name}', using raw result`);
      console.warn(`Validation error: ${directValidation.error.message}`);

      // For maximum flexibility, we'll accept the raw result
      // Note: This sacrifices some type safety but enables working with unpredictable LLM outputs
      // The type assertion is necessary to satisfy TypeScript
      return parsedResult as T;
    }

    // Return parsed result with type assertion
    return parsedResult as T;
  } catch (error: unknown) {
    // Handle JSON parsing errors
    if (!(error instanceof Error)) {
      throw new Error('Unknown error parsing LLM response');
    }

    // If it's a parsing error vs. schema validation error
    if (error.message.startsWith('Schema validation failed')) {
      throw error; // Rethrow schema errors unchanged
    }

    // For JSON parsing errors, include a preview of the response
    const preview =
      responseText.length > 100 ? `${responseText.substring(0, 100)}...` : responseText;
    throw new Error(`Failed to parse LLM response as JSON: ${preview}`);
  }
}

// End of file

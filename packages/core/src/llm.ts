/**
 * LLM Integration using Ollama Provider
 *
 * This module implements Chain of Code principles for interacting with LLMs,
 * with clear error handling and type safety.
 */

// Direct fetch-based API integration for Ollama

import { generateSchemaInfoForHint } from './schema-description.ts';
import type { Hint, JSONValue } from './types.ts';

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
  systemPrompt?: string;
}

/**
 * Standardized response from LLM completion
 */
export interface CompleteResponse {
  text: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

/**
 * Generate text using the LLM
 */
export async function complete(
  prompt: string,
  options: CompleteOptions = {},
): Promise<CompleteResponse> {
  const model = options.model ?? DEFAULT_MODEL;
  const temperature = options.temperature ?? 0.7;
  const maxTokens = options.maxTokens ?? 2048;

  // Log request details when debug is enabled
  if (options.debug) {
    console.debug(
      `LLM Request: model=${model}, temperature=${temperature}, maxTokens=${maxTokens}`,
    );
    console.debug(`System Prompt: ${options.systemPrompt ?? 'Not provided'}`);
    console.debug(`User Prompt: ${prompt}`);
  }

  try {
    // Create the messages array with the system prompt and user prompt
    const messages = [
      ...(options.systemPrompt
        ? [
            {
              role: 'system',
              content: options.systemPrompt,
            },
          ]
        : []),
      {
        role: 'user',
        content: prompt,
      },
    ];

    // Call the Ollama API directly using fetch for maximum compatibility
    const response = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens: maxTokens,
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
    }

    // Parse response and safely extract content
    const result = (await response.json()) as {
      choices?: {
        message?: {
          content?: string;
        };
      }[];
    };
    const resultText = result.choices?.[0]?.message?.content ?? '';

    // Log response details when debug is enabled
    if (options.debug) {
      const length = resultText.length;
      const previewLength = Math.min(length, 100);
      console.debug(
        `LLM Response (${length} chars): ${resultText.substring(0, previewLength)}${previewLength < length ? '...' : ''}`,
      );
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
/**
 * Default system prompt for JSON-only responses
 */
const DEFAULT_JSON_SYSTEM_PROMPT =
  'You are an AI assistant that generates valid JSON responses based on schema requirements.\n\n' +
  'When responding to user requests, you MUST:\n\n' +
  '1. Return ONLY valid JSON that matches the specified schema exactly\n' +
  '2. Follow all formatting requirements precisely\n' +
  '3. Include NO additional text, explanations, or markdown before or after the JSON\n' +
  '4. Never use code blocks, quotation marks, or other formatting around the JSON response\n\n' +
  'Examples in this prompt will use the following format:\n' +
  '<input>\n' +
  'function_name(param1, param2)\n' +
  '</input>\n\n' +
  '<output>\n' +
  '{"result": "value"}\n' +
  '</output>\n\n' +
  'Your responses should match the format shown in the <output> section, without the <output> tags.\n\n' +
  'IMPORTANT: Your entire response must be ONLY the JSON object or value requested.\n' +
  'Failure to follow these instructions will result in an error.';

export async function callLLM<T extends JSONValue>(
  name: string,
  args: unknown[],
  hint?: Hint<T>,
  options: CompleteOptions = {},
): Promise<T> {
  // Set a default system prompt for JSON responses if none is provided
  options.systemPrompt ??= DEFAULT_JSON_SYSTEM_PROMPT;

  // Check if we're using the phi model which needs special handling
  const isPhi = options.model === 'phi' || process.env['OPENLOOM_MODEL'] === 'phi';

  // Use a much lower temperature for phi model to make responses more deterministic
  if (isPhi && options.temperature === undefined) {
    options.temperature = 0.1; // Lower temperature for more deterministic responses
  }

  // Build the prompt
  const promptParts: string[] = [];

  // Add function call as first part of the prompt
  const callText = `${name}(${args.map((arg) => JSON.stringify(arg)).join(', ')})`;
  promptParts.push(callText);

  // Add schema information if hint is provided
  if (hint) {
    try {
      // Generate schema information based on the hint
      // Make sure generateSchemaInfoForHint is properly typed to return a string
      const schemaInfo = generateSchemaInfoForHint(name, hint);
      promptParts.push(schemaInfo);
    } catch (error) {
      console.warn(
        `Error generating schema info for hint: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      // Continue without schema info
    }
  }

  // Join all prompt parts
  const promptText = promptParts.join('\n\n');

  // Enable debug mode to log prompt and response for phi model
  if (isPhi) {
    options.debug = true;
  }

  // Log start of LLM call in debug mode
  if (options.debug) {
    console.info(`Calling LLM for ${name} with ${args.length} args`);
  }

  // Call LLM
  const response = await complete(promptText, options);

  // Parse response as JSON
  try {
    // Extract response text
    const responseText = response.text.trim();

    // Parse response as JSON and ensure it matches the expected type
    const result: unknown = JSON.parse(responseText);

    // Validate that the result matches the expected type  
    const schema = hint?.returns;
    if (schema) {
      const validation = schema.safeParse(result);
      if (!validation.success) {
        throw new Error(`Response validation failed: ${JSON.stringify(validation.error.issues)}`);
      }
      return validation.data as T;
    }

    // If no schema is provided, assume the response is valid
    return result as T;
  } catch (error) {
    // Enhance error handling for schema-related errors
    if (error instanceof Error && error.message.includes('zodSchemaError')) {
      throw error; // Rethrow schema errors unchanged
    }

    // For JSON parsing errors, include a preview of the response
    const preview =
      response.text.length > 100 ? `${response.text.substring(0, 100)}...` : response.text;
    throw new Error(`Failed to parse LLM response as JSON: ${preview}`);
  }
}

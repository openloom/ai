/**
 * LLM Integration using Ollama Provider
 *
 * This module implements Chain of Code principles for interacting with LLMs,
 * with clear error handling and type safety.
 */

import { generateText } from 'ai';
import { ollama } from 'ollama-ai-provider';
import { z } from 'zod';
import { zodToJsonSchema } from 'zod-to-json-schema';

/**
 * Interface for placeholder examples
 */
interface PlaceholderExample<T> {
  args: unknown[];
  returns: T;
}

/**
 * Converts a Zod schema to a user-friendly description using JSON Schema
 */
function describeZodSchema(schema: z.ZodType): string {
  try {
    // Convert the Zod schema to JSON Schema
    const jsonSchema = zodToJsonSchema(schema, {
      $refStrategy: 'none',
    });

    // Extract the type information using a simpler, more type-safe approach
    let description = 'A value';

    // Use type assertions with proper type guards
    const schemaObj = jsonSchema as Record<string, unknown>;

    // Handle primitive types
    if (schemaObj['type'] === 'string') {
      description = 'A string value (e.g., "example text")';

      // Add string-specific constraints
      const stringConstraints: string[] = [];

      // Check for length constraints
      if (typeof schemaObj['minLength'] === 'number') {
        stringConstraints.push(`min length: ${schemaObj['minLength']}`);
      }

      if (typeof schemaObj['maxLength'] === 'number') {
        stringConstraints.push(`max length: ${schemaObj['maxLength']}`);
      }

      // Handle regex pattern - this is especially important for the calculation schema
      if (schemaObj['pattern'] && typeof schemaObj['pattern'] === 'string') {
        // Check for a readable description of the pattern
        let patternDesc = `matches pattern: ${schemaObj['pattern']}`;

        // Different libraries might store pattern descriptions in different places
        // Zod often includes this information in the errorMap
        if (
          typeof schemaObj['patternErrorMessage'] === 'string' &&
          schemaObj['patternErrorMessage']
        ) {
          patternDesc = schemaObj['patternErrorMessage'];
        } else if (typeof schemaObj['format'] === 'string' && schemaObj['format']) {
          patternDesc = `must be a valid ${schemaObj['format']}`;
        }

        stringConstraints.push(patternDesc);
      }

      // Add all string constraints to the description
      if (stringConstraints.length > 0) {
        description += ` with ${stringConstraints.join(', ')}`;
      }
    } else if (schemaObj['type'] === 'number' || schemaObj['type'] === 'integer') {
      description = schemaObj['type'] === 'integer' ? 'An integer value' : 'A number value';

      // Add constraints if available
      const constraints: string[] = [];

      // Process numeric constraints
      if (typeof schemaObj['minimum'] === 'number') {
        constraints.push(`minimum: ${schemaObj['minimum']}`);
      }

      if (typeof schemaObj['maximum'] === 'number') {
        constraints.push(`maximum: ${schemaObj['maximum']}`);
      }

      // Extract constraint messages/descriptions from errorMap
      if (schemaObj['errorMap'] && typeof schemaObj['errorMap'] === 'object') {
        // Find constraint messages if they exist
        const errorMap = schemaObj['errorMap'] as Record<string, unknown>;
        if (errorMap['message'] && typeof errorMap['message'] === 'string') {
          constraints.push(errorMap['message']);
        }
      }

      // Add pattern information for regex constraints
      if (schemaObj['pattern'] && typeof schemaObj['pattern'] === 'string') {
        let patternDesc = `matches pattern: ${schemaObj['pattern']}`;

        // See if there's a description for this pattern
        if (
          schemaObj['patternDescription'] &&
          typeof schemaObj['patternDescription'] === 'string'
        ) {
          patternDesc = schemaObj['patternDescription'];
        } else if (schemaObj['errorMap'] && typeof schemaObj['errorMap'] === 'object') {
          const errorMap = schemaObj['errorMap'] as Record<string, unknown>;
          if (
            errorMap['message'] &&
            typeof errorMap['message'] === 'string' &&
            errorMap['message'].includes('pattern')
          ) {
            patternDesc = errorMap['message'];
          }
        }

        constraints.push(patternDesc);
      }

      // Include constraints in the description
      if (constraints.length > 0) {
        description += ` with ${constraints.join(', ')}`;
      }

      description += ' (e.g., 42)';
    } else if (schemaObj['type'] === 'boolean') {
      description = 'A boolean value (true or false)';
    } else if (schemaObj['type'] === 'null') {
      description = 'The value null';
    } else if (schemaObj['type'] === 'array') {
      description = 'An array of values';

      // Try to describe the array items if possible
      const items = schemaObj['items'] as Record<string, unknown> | undefined;
      if (items && typeof items['type'] === 'string') {
        // Start with basic type description
        let itemDesc = items['type']; // We already checked it's a string above

        // Add item description if available
        if (items['description'] && typeof items['description'] === 'string') {
          itemDesc = items['description'];
        } else {
          // Try to add any constraints to basic types
          if (items['type'] === 'string') {
            const constraints: string[] = [];

            if (typeof items['minLength'] === 'number') {
              constraints.push(`min length: ${items['minLength']}`);
            }

            if (typeof items['maxLength'] === 'number') {
              constraints.push(`max length: ${items['maxLength']}`);
            }

            if (constraints.length > 0) {
              itemDesc += ` with ${constraints.join(', ')}`;
            }
          }
        }

        description = `An array of ${itemDesc}`;
      }

      // Add array constraints if available
      const arrayConstraints: string[] = [];

      // Add minimum/maximum items constraints with clearer language
      if (typeof schemaObj['minItems'] === 'number') {
        arrayConstraints.push(
          `minimum ${schemaObj['minItems']} item${schemaObj['minItems'] === 1 ? '' : 's'} required`,
        );
      }

      if (typeof schemaObj['maxItems'] === 'number') {
        arrayConstraints.push(
          `maximum ${schemaObj['maxItems']} item${schemaObj['maxItems'] === 1 ? '' : 's'} allowed`,
        );
      }

      // Add uniqueItems constraint if present
      if (schemaObj['uniqueItems'] === true) {
        arrayConstraints.push('all items must be unique');
      }

      // Include array constraints in the description
      if (arrayConstraints.length > 0) {
        description += ` with ${arrayConstraints.join(', ')}`;
      }
    } else if (schemaObj['type'] === 'object') {
      description = 'An object';

      // Add property information when available
      const properties = schemaObj['properties'] as Record<string, unknown> | undefined;
      if (properties) {
        const propNames = Object.keys(properties);
        if (propNames.length > 0) {
          description += ` with ${propNames.length} ${propNames.length === 1 ? 'property' : 'properties'}`;

          // If there aren't too many properties, list them with their constraints
          if (propNames.length <= 5) {
            const propDetails: string[] = [];

            for (const propName of propNames) {
              const propSchema = properties[propName] as Record<string, unknown>;
              let propDetail = propName;

              // Add description if available
              if (propSchema['description'] && typeof propSchema['description'] === 'string') {
                propDetail += ` (${propSchema['description']})`;
              }

              // Add constraints like min/max length for strings
              if (propSchema['type'] === 'string') {
                const constraints: string[] = [];

                if (typeof propSchema['minLength'] === 'number') {
                  constraints.push(`min: ${propSchema['minLength']}`);
                }

                if (typeof propSchema['maxLength'] === 'number') {
                  constraints.push(`max: ${propSchema['maxLength']}`);
                }

                if (constraints.length > 0) {
                  propDetail += ` [${constraints.join(', ')}]`;
                }
              }

              propDetails.push(propDetail);
            }

            description += `: ${propDetails.join(', ')}`;
          }
        }
      }
    }

    // Handle enum values with improved formatting
    if (Array.isArray(schemaObj['enum']) && schemaObj['enum'].length > 0) {
      const enumValues = schemaObj['enum'];
      let enumDescription: string;

      // Improve readability based on the number of enum values
      if (enumValues.length <= 5) {
        // For a small number of options, list them all nicely formatted
        const formattedValues = enumValues
          .map((v) => (typeof v === 'string' ? `"${v}"` : String(v)))
          .join(', ');
        enumDescription = `One of the following values: ${formattedValues}`;
      } else {
        // For many options, just mention the count
        enumDescription = `One of ${enumValues.length} predefined values`;

        // Show a few examples if available
        const examples = enumValues.slice(0, 3);
        const formattedExamples = examples
          .map((v) => (typeof v === 'string' ? `"${v}"` : String(v)))
          .join(', ');
        enumDescription += ` (e.g., ${formattedExamples}...)`;
      }

      // If we have a meaningful type description already, add this as a constraint
      // Otherwise, replace the entire description
      if (description !== 'A value') {
        description += ` - ${enumDescription}`;
      } else {
        description = enumDescription;
      }
    }

    // Handle union types
    if (Array.isArray(schemaObj['oneOf']) || Array.isArray(schemaObj['anyOf'])) {
      description = 'One of several possible formats (see examples for details)';
    }

    // Handle intersection types
    if (Array.isArray(schemaObj['allOf'])) {
      description = 'A value matching multiple schema requirements combined';
    }

    // Prioritize schema description from Zod if available
    // This should be shown first, not as a fallback
    if (typeof schemaObj['description'] === 'string' && schemaObj['description']) {
      // If we have a description, use it as the primary description
      // and keep any additional type information as details
      const descriptionText = schemaObj['description'];
      if (description === 'A value') {
        description = descriptionText;
      } else {
        description = `${descriptionText} (${description})`;
      }
    } else if (typeof schemaObj['title'] === 'string' && schemaObj['title']) {
      // Use title as a fallback if no description is available
      description = schemaObj['title'];
    }

    return description;
  } catch (e) {
    // If JSON Schema conversion fails, fall back to simple type descriptions
    console.warn(
      'Error converting schema to JSON Schema:',
      e instanceof Error ? e.message : String(e),
    );

    // Using instanceof checks to determine schema type safely
    if (schema instanceof z.ZodString) {
      return 'A string value';
    } else if (schema instanceof z.ZodNumber) {
      return 'A number value';
    } else if (schema instanceof z.ZodBoolean) {
      return 'A boolean value (true or false)';
    } else if (schema instanceof z.ZodArray) {
      return 'An array of values';
    } else if (schema instanceof z.ZodObject) {
      return 'An object with properties';
    } else {
      return 'A value matching the expected format (see examples)';
    }
  }
}

// Configuration constants
const DEFAULT_MODEL = process.env['OPENLOOM_MODEL'] ?? 'mistral';
const BASE_URL = process.env['OLLAMA_BASE_URL'] ?? 'http://localhost:11434/v1';

// Log configuration on startup
console.info(`LLM Configuration: Model=${DEFAULT_MODEL}, API=${BASE_URL}`);

/**
 * Options for LLM text generation
 */
interface CompleteOptions {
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
  hint: {
    schema?: z.ZodType<T>;
    description?: string;
    examples?: PlaceholderExample<T>[];
  } = {},
  options: CompleteOptions = {},
): Promise<T> {
  // Build the prompt
  const promptParts: string[] = [];

  // Add function-style call format
  let callText = `Generate ${name}(`;
  args.forEach((arg, i) => {
    callText += JSON.stringify(arg);
    if (i < args.length - 1) callText += ', ';
  });
  callText += ')';
  promptParts.push(callText);

  // Add description if provided
  if (hint.description) {
    promptParts.push(`Description: ${hint.description}`);
  }

  // Add schema information if available
  if (hint.schema) {
    try {
      let schemaInfo = 'Expected response format:';

      // Use Zod's schema information to generate a high-level description
      // but without detailed constraints
      const jsonSchema = zodToJsonSchema(hint.schema, {
        $refStrategy: 'none',
      });

      // Extract a clean high-level description without constraints
      let schemaDescription: string;

      const typedJsonSchema = jsonSchema as Record<string, unknown>;

      if (
        typeof typedJsonSchema === 'object' &&
        typedJsonSchema &&
        'description' in typedJsonSchema &&
        typeof typedJsonSchema['description'] === 'string' &&
        typedJsonSchema['description']
      ) {
        // Use the top-level description if available
        schemaDescription = typedJsonSchema['description'];
      } else {
        // Fallback to basic type description
        schemaDescription = getBasicTypeDescription(typedJsonSchema);
      }

      /**
       * Helper function to get a basic type description from a JSON schema
       * without including detailed constraints
       */
      function getBasicTypeDescription(schema: unknown): string {
        if (typeof schema !== 'object' || schema === null) {
          return 'A value';
        }

        const schemaObj = schema as Record<string, unknown>;

        // Check type and return appropriate description
        if ('type' in schemaObj && typeof schemaObj['type'] === 'string') {
          const typeName = schemaObj['type'];
          switch (typeName) {
            case 'string':
              return 'A string value';
            case 'number':
              return 'A number value';
            case 'integer':
              return 'An integer value';
            case 'boolean':
              return 'A boolean value (true or false)';
            case 'array':
              return 'An array of values';
            case 'object':
              return 'An object with properties';
            default:
              return `A ${typeName} value`;
          }
        }

        return 'A value matching the schema';
      }

      // Add the high-level description without constraints
      schemaInfo += `\n- ${schemaDescription}`;

      // Add helpful examples if available
      if (hint.examples?.length && hint.examples[0]?.returns !== undefined) {
        // For object schemas, show the structure based on examples with constraints
        const example = hint.examples[0].returns;

        if (
          typeof jsonSchema === 'object' &&
          jsonSchema &&
          jsonSchema.type === 'object' &&
          jsonSchema.properties &&
          example &&
          typeof example === 'object' &&
          !Array.isArray(example)
        ) {
          schemaInfo += '\n  Expected properties:';

          /**
           * Helper function to safely access schema properties with proper type checking
           */
          function safeGetProperty(
            obj: Record<string, unknown> | null | undefined,
            prop: string,
            type: string,
          ): unknown {
            if (!obj || typeof obj !== 'object') return undefined;

            if (prop in obj && typeof obj[prop] === type) {
              return obj[prop];
            }
            return undefined;
          }

          // Safely convert jsonSchema to a workable typed object
          const typedSchema =
            typeof jsonSchema === 'object' && jsonSchema
              ? (jsonSchema as Record<string, unknown>)
              : {};
          const propertiesMap = (safeGetProperty(typedSchema, 'properties', 'object') ??
            {}) as Record<string, unknown>;

          // For each property in the example, get its constraints
          Object.entries(example).forEach(([key, value]) => {
            const valueType = typeof value;
            let propDescription = `${key}: ${valueType}`;

            // Add property description and constraints if available in the schema
            const propSchema = propertiesMap[key] as Record<string, unknown> | undefined;
            if (propSchema && typeof propSchema === 'object') {
              // Add description if available
              const description = safeGetProperty(propSchema, 'description', 'string') as
                | string
                | undefined;
              if (description) {
                propDescription += ` (${description})`;
              }

              // Add constraints based on property type
              const constraints: string[] = [];
              const propType = safeGetProperty(propSchema, 'type', 'string') as string | undefined;

              if (propType === 'string') {
                const minLength = safeGetProperty(propSchema, 'minLength', 'number') as
                  | number
                  | undefined;
                if (minLength !== undefined) {
                  constraints.push(`min: ${minLength}`);
                }

                const maxLength = safeGetProperty(propSchema, 'maxLength', 'number') as
                  | number
                  | undefined;
                if (maxLength !== undefined) {
                  constraints.push(`max: ${maxLength}`);
                }

                const pattern = safeGetProperty(propSchema, 'pattern', 'string') as
                  | string
                  | undefined;
                if (pattern) {
                  constraints.push(`pattern: ${pattern}`);
                }

                const enumValues = safeGetProperty(propSchema, 'enum', 'object');
                if (Array.isArray(enumValues)) {
                  if (enumValues.length <= 4) {
                    const options = enumValues
                      .map((v) => (typeof v === 'string' ? `"${v}"` : String(v)))
                      .join(', ');
                    constraints.push(`one of: ${options}`);
                  } else {
                    constraints.push(`from ${enumValues.length} predefined values`);
                  }
                }
              } else if (propType === 'array') {
                const minItems = safeGetProperty(propSchema, 'minItems', 'number') as
                  | number
                  | undefined;
                if (minItems !== undefined) {
                  constraints.push(`min items: ${minItems}`);
                }

                const maxItems = safeGetProperty(propSchema, 'maxItems', 'number') as
                  | number
                  | undefined;
                if (maxItems !== undefined) {
                  constraints.push(`max items: ${maxItems}`);
                }
              } else if (propType === 'number' || propType === 'integer') {
                const minimum = safeGetProperty(propSchema, 'minimum', 'number') as
                  | number
                  | undefined;
                if (minimum !== undefined) {
                  constraints.push(`min: ${minimum}`);
                }

                const maximum = safeGetProperty(propSchema, 'maximum', 'number') as
                  | number
                  | undefined;
                if (maximum !== undefined) {
                  constraints.push(`max: ${maximum}`);
                }
              }

              // Add all constraints
              if (constraints.length > 0) {
                propDescription += ` [${constraints.join(', ')}]`;
              }
            }

            // For nested objects, add additional detail
            if (valueType === 'object' && value !== null && !Array.isArray(value)) {
              propDescription += ' (nested object)';
            } else if (Array.isArray(value)) {
              const itemDesc = value.length > 0 ? typeof value[0] : 'any';
              propDescription += ` (array of ${itemDesc})`;
            }

            schemaInfo += `\n  - ${propDescription}`;
          });
        } else {
          // For non-object schemas, just use the normal description
          const fullDescription = describeZodSchema(hint.schema);
          schemaInfo = 'Expected response format:';
          schemaInfo += `\n- ${fullDescription}`;
        }
      }

      // Add validation notes if examples are provided
      if (hint.examples?.length) {
        schemaInfo += '\n\nNote: The response will be validated against the expected schema.';
      }

      promptParts.push(schemaInfo);
    } catch (inferenceError: unknown) {
      // If schema inference fails, add a generic guidance
      const errorMessage =
        inferenceError instanceof Error ? inferenceError.message : String(inferenceError);
      console.warn(`Schema inference failed: ${errorMessage}`);
      promptParts.push('Please return your response in a simple, clean JSON format.');
    }
  }

  // Add examples if provided
  if (hint.examples?.length) {
    promptParts.push('Examples:');
    hint.examples.forEach((example) => {
      // Format the example in natural language
      const exampleArgs = Array.isArray(example.args) ? example.args : [];
      const formattedExample = formatExampleInNaturalLanguage(name, exampleArgs, example.returns);
      promptParts.push(formattedExample);
    });
  }

  /**
   * Formats an example in natural language
   */
  function formatExampleInNaturalLanguage(
    funcName: string,
    args: unknown[],
    returns: unknown,
  ): string {
    // Format the arguments as a string
    const argsText = args
      .map((arg) => {
        if (typeof arg === 'string') {
          return `"${arg}"`;
        } else if (arg === null) {
          return 'null';
        } else if (typeof arg === 'object') {
          // Handle object serialization safely
          try {
            return JSON.stringify(arg);
          } catch {
            return '[complex object]';
          }
        }
        return String(arg);
      })
      .join(', ');

    // Build the example description
    let exampleText = `When called with ${funcName}(${argsText}), the result should be:`;

    // Format the return value based on its type
    if (returns === null) {
      exampleText += '\nnull';
    } else if (typeof returns === 'string') {
      exampleText += `\n"${returns}"`;
    } else if (typeof returns === 'object') {
      // For objects, preserve structure but in a more readable way
      try {
        exampleText += '\n' + JSON.stringify(returns, null, 2);
      } catch {
        exampleText += '\n[complex object that cannot be stringified]';
      }
    } else {
      exampleText += '\n' + String(returns);
    }

    return exampleText;
  }

  // Add instruction for JSON format
  promptParts.push('Return your response as a valid JSON object.');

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
    if (hint.schema) {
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
            const errors = returnsValidation.error.errors;
            process.stderr.write(
              `Schema validation failed for placeholder '${name}', using raw result\nValidation error: ${JSON.stringify(errors, null, 2)}\n`,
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

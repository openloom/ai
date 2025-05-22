/**
 * Schema Description Utilities
 *
 * This module provides utilities for describing Zod schemas in a user-friendly way,
 * converting JSON Schema to natural language descriptions.
 */

import { z } from 'zod/v4';
import type { JSONSchema } from 'zod/v4/core';

import {
  extractPropertyInfo,
  PropertiesSection,
  DescriptionSection,
  ExamplesSection,
  PromptStructure,
  SchemaFormatSection,
} from './prompt-structure.ts';
import type { Example, Hint } from './types.ts';

type SomeSchema = JSONSchema.Schema;

/**
 * Interface for property description options
 */
export interface PropertyDescriptionOptions {
  /** Include constraints like min/max in the description */
  includeConstraints?: boolean;
  /** Maximum number of enumeration values to list explicitly */
  maxEnumValues?: number;
  /** Whether the property is required */
  required?: boolean;
}

// =============== UTILITY FUNCTIONS ===============

/**
 * Convert a Zod schema to JSON Schema
 */
export function zodToJsonSchema(schema: z.ZodType): SomeSchema {
  return z.toJSONSchema(schema) as SomeSchema;
}

/**
 * Format a value for display in constraints or descriptions
 */
function formatValue(value: unknown): string {
  return typeof value === 'string' ? `"${value}"` : String(value);
}

/**
 * Format a list of values for display (e.g., enum options)
 */
function formatValueList(values: unknown[]): string {
  return values.map(formatValue).join(', ');
}

/**
 * Extract enum values from a schema object
 */
function extractEnumValues(schema: SomeSchema): unknown[] | undefined {
  // Direct enum array (Zod v4 standard format)
  const enumValues = schema.enum;
  if (Array.isArray(enumValues)) {
    return enumValues;
  }

  // Check for anyOf pattern which might be used for enums
  const anyOf = cast(schema.anyOf);
  if (Array.isArray(anyOf) && anyOf.length > 0) {
    // Extract const values from anyOf array items
    return anyOf.map((item) => item.const).filter((v) => v !== undefined);
  }

  return undefined;
}

/**
 * Create a constraint description for enum values
 */
function formatEnumConstraint(values: unknown[], maxItems = 4): string {
  if (values.length <= maxItems) {
    return `one of: ${formatValueList(values)}`;
  }
  return `from ${values.length} predefined values`;
}

/**
 * Add string-specific constraints to the constraints array
 */
function addStringConstraints(schema: JSONSchema.StringSchema, constraints: string[]): void {
  const minLength = schema.minLength;
  if (minLength !== undefined) {
    constraints.push(`min: ${minLength}`);
  }

  const maxLength = schema.maxLength;
  if (maxLength !== undefined) {
    constraints.push(`max: ${maxLength}`);
  }

  const pattern = schema.pattern;
  if (pattern) {
    constraints.push(`pattern: ${pattern}`);
  }
}

/**
 * Add array-specific constraints to the constraints array
 */
export function getArrayConstraints(
  schema: JSONSchema.ArraySchema,
  constraints: string[] = [],
): string[] {
  const minItems = schema.minItems;
  if (minItems !== undefined) {
    constraints.push(`min items: ${minItems}`);
  }

  const maxItems = schema.maxItems;
  if (maxItems !== undefined) {
    constraints.push(`max items: ${maxItems}`);
  }

  const uniqueItems = schema.uniqueItems;
  if (uniqueItems === true) {
    constraints.push('all items must be unique');
  }

  return constraints;
}

/**
 * Add number-specific constraints to the constraints array
 */
function addNumberConstraints(
  schema: JSONSchema.NumberSchema | JSONSchema.IntegerSchema,
  constraints: string[],
): void {
  const minimum = schema.minimum;
  if (minimum !== undefined) {
    constraints.push(`min: ${minimum}`);
  }

  const maximum = schema.maximum;
  if (maximum !== undefined) {
    constraints.push(`max: ${maximum}`);
  }

  const multipleOf = schema.multipleOf;
  if (multipleOf !== undefined) {
    constraints.push(`multiple of: ${multipleOf}`);
  }
}

/**
 * Get all constraints for a schema based on its type
 */
function getConstraints(schema: SomeSchema): string[] {
  const constraints: string[] = [];

  // Check for enum values first (applies to any type)
  const enumValues = extractEnumValues(schema);
  if (enumValues && enumValues.length > 0) {
    constraints.push(formatEnumConstraint(enumValues));
    return constraints; // Enums are usually the primary constraint
  }

  // Handle type-specific constraints
  if (schema.type === 'string') {
    addStringConstraints(schema, constraints);
  } else if (schema.type === 'array') {
    getArrayConstraints(schema, constraints);
  } else if (schema.type === 'number' || schema.type === 'integer') {
    addNumberConstraints(schema, constraints);
  }

  return constraints;
}

// =============== PUBLIC API FUNCTIONS ===============

export function schemaIsType<T extends SomeSchema['type']>(
  type: T,
): (schema: SomeSchema | JSONSchema.BaseSchema) => schema is Extract<SomeSchema, { type: T }>;
export function schemaIsType<T extends SomeSchema['type']>(
  type: T,
  schema: SomeSchema | JSONSchema.BaseSchema,
): schema is Extract<SomeSchema, { type: T }>;
export function schemaIsType(
  type: SomeSchema['type'],
  schema?: SomeSchema | JSONSchema.BaseSchema,
): unknown {
  if (schema) {
    return schema.type === type;
  }

  return (schema: SomeSchema) => schema.type === type;
}

/**
 * Get constraints for a string property
 */
export function getStringConstraints(schema: JSONSchema.StringSchema): string[] {
  const constraints: string[] = [];
  addStringConstraints(schema, constraints);

  // Check for enum values (either direct or via anyOf)
  const enumValues = extractEnumValues(schema);
  if (enumValues && enumValues.length > 0) {
    constraints.push(formatEnumConstraint(enumValues));
  }

  return constraints;
}

/**
 * Get constraints for a number property
 */
export function getNumberConstraints(
  schema: JSONSchema.NumberSchema | JSONSchema.IntegerSchema,
): string[] {
  const constraints: string[] = [];
  addNumberConstraints(schema, constraints);
  return constraints;
}

/**
 * Get a basic type description from a JSON schema
 */
export function getBasicTypeDescription(schema: SomeSchema): string {
  if (typeof schema !== 'object') {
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
        return 'An array';
      case 'object':
        return 'An object';
      default:
        return `A ${typeName} value`;
    }
  }

  return 'A value matching the schema';
}

/**
 * Get a rich description of enum values
 */
export function getEnumDescription(enumValues: unknown[], maxItems = 5): string {
  if (enumValues.length <= maxItems) {
    return `One of the following values: ${formatValueList(enumValues)}`;
  }

  const description = `One of ${enumValues.length} predefined values`;
  const examples = enumValues.slice(0, 3);
  return `${description} (e.g., ${formatValueList(examples)}...)`;
}

/**
 * Get a description of an object property
 */
export function getPropertyDescription(
  name: string,
  schema: SomeSchema,
  options: PropertyDescriptionOptions = {},
): string {
  const type = schema.type;
  let description = `${name}: ${type}`;

  // Add description from schema if available
  const propDescription = schema.description;
  if (propDescription) {
    description += ` (${propDescription})`;
  }

  // Add constraints if requested
  if (options.includeConstraints !== false) {
    const constraints = getConstraints(schema);

    if (options.required) {
      constraints.push('required');
    }

    if (constraints.length > 0) {
      description += ` [${constraints.join(', ')}]`;
    }
  }

  return description;
}

/**
 * Generate a comprehensive description of a Zod schema
 */
export function describeSchema(schema: z.ZodType): string {
  try {
    // Convert the Zod schema to JSON Schema
    const jsonSchema = zodToJsonSchema(schema);

    // Start with a basic description based on the type
    let description = getBasicTypeDescription(jsonSchema);

    // Handle primitive types with constraints
    if (
      jsonSchema.type === 'string' ||
      jsonSchema.type === 'number' ||
      jsonSchema.type === 'integer' ||
      jsonSchema.type === 'array'
    ) {
      const constraints = getConstraints(jsonSchema);
      if (constraints.length > 0) {
        description += ` with ${constraints.join(', ')}`;
      }

      // Add examples for numeric types
      if (jsonSchema.type === 'number') {
        description += ' (e.g., 42.5)';
      } else if (jsonSchema.type === 'integer') {
        description += ' (e.g., 42)';
      }

      // Try to enhance array item descriptions
      if (jsonSchema.type === 'array') {
        const items = jsonSchema.items as JSONSchema.Schema | JSONSchema.Schema[] | undefined;
        if (items && !Array.isArray(items)) {
          // Set description based on type or description
          const itemType = items.type;
          if (typeof itemType === 'string') {
            description = `An array of ${itemType} values`;

            // Use description from items if available
            if (items.description) {
              description = `An array of ${items.description}`;
            }
          }
        }
      }
    } else if (jsonSchema.type === 'object') {
      // Add property information when available
      const properties = cast(jsonSchema.properties);
      if (properties) {
        const propNames = Object.keys(properties);
        if (propNames.length > 0) {
          description += ` with ${propNames.length} ${propNames.length === 1 ? 'property' : 'properties'}`;

          // If there aren't too many properties, list them with their constraints
          if (propNames.length <= 5) {
            const propDetails: string[] = [];

            for (const [propName, propSchema] of Object.entries(properties)) {
              propDetails.push(getPropertyDescription(propName, propSchema));
            }

            description += `: ${propDetails.join(', ')}`;
          }
        }
      }
    }

    // Handle enum values
    if (Array.isArray(jsonSchema.enum) && jsonSchema.enum.length > 0) {
      const enumDescription = getEnumDescription(jsonSchema.enum);

      // If we have a meaningful type description already, add this as a constraint
      // Otherwise, replace the entire description
      if (description !== 'A value') {
        description += ` - ${enumDescription}`;
      } else {
        description = enumDescription;
      }
    }

    // Handle union and intersection types
    if (Array.isArray(jsonSchema.oneOf) || Array.isArray(jsonSchema.anyOf)) {
      description = 'One of several possible formats (see examples for details)';
    }

    if (Array.isArray(jsonSchema.allOf)) {
      description = 'A value matching multiple schema requirements combined';
    }

    // Prioritize schema description from Zod if available
    if (typeof jsonSchema.description === 'string' && jsonSchema.description) {
      const descriptionText = jsonSchema.description;
      if (description === 'A value') {
        description = descriptionText;
      } else {
        description = `${descriptionText} (${description})`;
      }
    } else if (typeof jsonSchema.title === 'string' && jsonSchema.title) {
      // Use title as a fallback if no description is available
      if (description === 'A value') {
        description = jsonSchema.title;
      } else {
        description = `${jsonSchema.title} (${description})`;
      }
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

/**
 * Formats an example in natural language
 */
export function formatExampleInNaturalLanguage(_funcName: string, example: Example): string {
  // Format the arguments as a string
  const args = example.args;
  const argsText =
    args.length === 1
      ? JSON.stringify(args[0])
      : '(' + args.map((arg) => JSON.stringify(arg)).join(', ') + ')';

  // Build the example description
  let exampleText = `When called with ${argsText}, the result should be:\n`;

  // Format the return value
  exampleText += '\n```json\n' + JSON.stringify(example.returns, null, 2) + '\n```';

  return exampleText;
}

/**
 * Generate a human-friendly description of a schema based on a hint
 * Uses the prompt structure abstraction for improved modularity and testing
 */
export function generateSchemaInfoForHint(
  functionName: string,
  { schema, examples, doc }: Hint,
): string {
  // Create sections array to build our prompt structure
  const sections = [];

  // Add documentation if provided
  if (doc) {
    sections.push(DescriptionSection.create(doc));
  }

  // Add schema information if provided
  if (schema) {
    try {
      const jsonSchema = zodToJsonSchema(schema);
      const schemaDescription = getBasicTypeDescription(jsonSchema);

      // Extract constraints from the schema for the format section
      const constraints = getConstraints(jsonSchema);

      // Add schema format section with constraints
      sections.push(SchemaFormatSection.create(schemaDescription, constraints));

      // For object schemas, detail the properties and their requirements
      if (jsonSchema.type === 'object' && jsonSchema.properties) {
        // Type guard to safely handle properties
        const isValidProperties = (obj: unknown): obj is Record<string, SomeSchema> => {
          return typeof obj === 'object' && obj !== null;
        };

        // Safely cast properties and required array
        const properties = isValidProperties(jsonSchema.properties) ? jsonSchema.properties : {};
        const required = Array.isArray(jsonSchema.required) ? jsonSchema.required : [];

        // Extract property information for each property with proper type checking
        const propertyInfos = Object.entries(properties).map(([propName, propSchema]) => {
          // Ensure propSchema is treated as SomeSchema
          // The extractPropertyInfo function will extract descriptions and constraints for us
          return extractPropertyInfo(propName, propSchema, required.includes(propName));
        });

        // Add properties section
        sections.push(PropertiesSection.create(propertyInfos));
      }
    } catch (error) {
      // Handle schema processing errors gracefully
      // Safely convert any error to a string for display
      const errorMessage = error instanceof Error ? error.message : String(error);
      sections.push(
        DescriptionSection.create(
          `Note: There was an issue processing the schema: ${errorMessage}. ` +
            `The schema information may be incomplete.`,
        ),
      );
    }
  }

  // Add examples if provided
  if (examples && examples.length > 0) {
    sections.push(ExamplesSection.create(functionName, examples));
  }

  // Create and render the prompt structure
  const promptStructure = PromptStructure.create(sections);
  return promptStructure.render();
}

/**
 * Convert a Zod type to a SomeSchema (JSONSchema.Schema)
 * with proper type safety
 */
export function toSomeSchema(schema: z.ZodType): SomeSchema {
  // Use the built-in Zod function to convert to JSON Schema
  const jsonSchema = z.toJSONSchema(schema);
  // Properly type the schema to ensure type safety
  return safeCastToSomeSchema(jsonSchema);
}

/**
 * Type guard to check if value is an object
 */
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Type guard to check if value is an array
 */
function isArray<T>(value: unknown): value is T[] {
  return Array.isArray(value);
}

/**
 * Safely cast a JSONSchema BaseSchema to SomeSchema
 */
export function safeCastToSomeSchema(schema: JSONSchema.BaseSchema): SomeSchema;
export function safeCastToSomeSchema(schema: JSONSchema.BaseSchema[]): SomeSchema[];
export function safeCastToSomeSchema(
  schema: Record<string, JSONSchema.BaseSchema>,
): Record<string, SomeSchema>;
export function safeCastToSomeSchema(
  schema: Record<string, JSONSchema.BaseSchema> | undefined,
): Record<string, SomeSchema> | undefined;
export function safeCastToSomeSchema(
  schema: JSONSchema.BaseSchema | undefined,
): SomeSchema | undefined;
export function safeCastToSomeSchema(
  schema: JSONSchema.BaseSchema[] | undefined,
): SomeSchema[] | undefined;
export function safeCastToSomeSchema(
  schema:
    | JSONSchema.BaseSchema
    | JSONSchema.BaseSchema[]
    | Record<string, JSONSchema.BaseSchema>
    | undefined,
): SomeSchema | SomeSchema[] | Record<string, SomeSchema> | undefined {
  if (schema === undefined) {
    return undefined;
  }

  if (isArray(schema)) {
    return schema.map((item) => safeCastToSomeSchema(item));
  }

  if (isObject(schema)) {
    // Handle both Record objects and BaseSchema objects
    // If it has properties typical of a schema record (with string keys)
    if ('properties' in schema || 'type' in schema) {
      // It's likely a schema object, return it safely typed
      return schema as SomeSchema;
    }

    // Otherwise it's a record of schemas
    const result: Record<string, SomeSchema> = {};
    for (const [key, value] of Object.entries(schema)) {
      result[key] = safeCastToSomeSchema(value as JSONSchema.BaseSchema);
    }
    return result;
  }

  // Fallback for primitive types or other values
  return schema as SomeSchema;
}

// For backward compatibility
export const cast = safeCastToSomeSchema;

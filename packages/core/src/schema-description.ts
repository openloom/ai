/**
 * Schema Description Utilities
 *
 * This module provides utilities for describing Zod schemas in a user-friendly way,
 * converting JSON Schema to natural language descriptions.
 */

import { z } from 'zod/v4';
import type { JSONSchema } from 'zod/v4/core';

import type { Hint, Example } from './types.ts';

/**
 * Types to represent various JSON Schema types with proper discrimination
 * This allows for proper type narrowing based on the 'type' field.
 */

// Base schema properties that are common to all schema types
interface BaseSchemaProps {
  description?: string;
  title?: string;
  enum?: unknown[];
  const?: unknown;
  default?: unknown;
  examples?: unknown[];
  oneOf?: SomeSchema[];
  anyOf?: SomeSchema[];
  allOf?: SomeSchema[];
}

// Object schema with properties
interface ObjectSchema extends BaseSchemaProps {
  type: 'object';
  properties?: Record<string, SomeSchema>;
  required?: string[];
  additionalProperties?: boolean | SomeSchema;
}

// Array schema with items
interface ArraySchema extends BaseSchemaProps {
  type: 'array';
  items?: SomeSchema | SomeSchema[];
  minItems?: number;
  maxItems?: number;
  uniqueItems?: boolean;
}

// String schema with string-specific validations
interface StringSchema extends BaseSchemaProps {
  type: 'string';
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  format?: string;
}

// Number schema with numeric validations
interface NumberSchema extends BaseSchemaProps {
  type: 'number';
  minimum?: number;
  maximum?: number;
  multipleOf?: number;
}

// Integer schema with numeric validations
interface IntegerSchema extends BaseSchemaProps {
  type: 'integer';
  minimum?: number;
  maximum?: number;
  multipleOf?: number;
}

// Boolean schema
interface BooleanSchema extends BaseSchemaProps {
  type: 'boolean';
}

// Null schema
interface NullSchema extends BaseSchemaProps {
  type: 'null';
}

// A schema with no type specified
interface UntypedSchema extends BaseSchemaProps {
  type?: undefined;
}

// Union of all schema types for proper type discrimination
type SomeSchema = 
  | ObjectSchema 
  | ArraySchema 
  | StringSchema 
  | NumberSchema 
  | IntegerSchema 
  | BooleanSchema 
  | NullSchema 
  | UntypedSchema;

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
// zodToJsonSchema is now imported from schema-utils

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
  if (schema.enum && Array.isArray(schema.enum)) {
    return schema.enum;
  }
  
  // Handle oneOf/anyOf if they exist
  const oneOfOptions = schema.oneOf;
  if (Array.isArray(oneOfOptions)) {
    // For oneOf with const values, extract those as enum options
    const constValues = oneOfOptions
      .map(option => option.const)
      .filter(value => value !== undefined);
      
    if (constValues.length > 0) {
      return constValues;
    }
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
function addStringConstraints(schema: StringSchema, constraints: string[]): void {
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
  schema: ArraySchema,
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
  schema: NumberSchema | IntegerSchema,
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
export function getStringConstraints(schema: StringSchema): string[] {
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
  schema: NumberSchema | IntegerSchema,
): string[] {
  const constraints: string[] = [];
  addNumberConstraints(schema, constraints);
  return constraints;
}

/**
 * Get a basic type description from a JSON schema
 */
export function getBasicTypeDescription(schema: SomeSchema | Record<string, unknown>): string {
  // Type guard to safely work with schema object
  const schemaObj = schema as Record<string, unknown>;
  
  // Early guard for no type
  if (!schemaObj['type']) {
    return 'A value';
  }

  // Check type and return appropriate description
  if ('type' in schemaObj && typeof schemaObj['type'] === 'string') {
    const typeName = schemaObj['type'];
    const description = schemaObj['description'] as string | undefined;
    
    switch (typeName) {
      case 'string':
        return description ? `A string (${description})` : 'A string';
      case 'number':
        return description ? `A number (${description})` : 'A number';
      case 'integer':
        return description ? `An integer (${description})` : 'An integer';
      case 'boolean':
        return description ? `A boolean (${description})` : 'A boolean';
      case 'array':
        return description ? `An array (${description})` : 'An array';
      case 'object':
        return description ? `An object (${description})` : 'An object';
      default:
        return description ? `A ${typeName} (${description})` : `A ${typeName}`;
    }
  }

  return 'A value';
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
/**
 * Extract property information from a JSON Schema object
 */
/**
 * Get enhanced type description for better array and object descriptions
 */
function getEnhancedTypeDescription(schema: Record<string, unknown>, basicType: string): string {
  if (basicType === 'array') {
    // Check if it's a tuple (has prefixItems)
    const prefixItems = schema['prefixItems'] as Record<string, unknown>[] | undefined;
    if (prefixItems && Array.isArray(prefixItems)) {
      // It's a tuple - show exactly N elements
      return `array with exactly ${prefixItems.length} elements`;
    }
    
    // Handle regular arrays with items descriptions
    const items = schema['items'] as Record<string, unknown> | undefined;
    if (items && typeof items === 'object') {
      const itemType = items['type'] as string;
      if (itemType) {
        return `array of ${itemType}s`;
      }
      // If items is an object without a type, it might be a complex schema
      return 'array of objects';
    }
    return 'array';
  } else if (basicType === 'object') {
    // For objects, we could enhance this further later
    return 'object';
  }
  
  // For primitive types, return as-is
  return basicType;
}

/**
 * Extract property information from a JSON Schema object
 */
function extractPropertyInfo(properties: Record<string, Record<string, unknown>>, key: string, required: string[] = []): {
  isRequired: boolean;
  description: string;
} {
  const schema = properties[key];
  if (!schema) {
    return { isRequired: false, description: 'Unknown property' };
  }
  
  // Get the type (string, number, array, etc.)
  const type = schema['type'] as string || 'unknown';
  
  // Get the description if available
  const schemaDescription = typeof schema['description'] === 'string' ? schema['description'] : undefined;
  
  // Format as: type (description) [constraints]
  let description = getEnhancedTypeDescription(schema, type);
  if (schemaDescription) {
    description += ` (${schemaDescription})`;
  }
  
  // Add constraints - convert schema to SomeSchema type for constraint extraction
  const constraints = getConstraints(schema as SomeSchema);
  if (constraints.length > 0) {
    description += ` [${constraints.join(', ')}]`;
  }
  
  return {
    isRequired: required.includes(key),
    description,
  };
}

export function describeSchema(schema: z.ZodType): string {
  try {
    // Use Zod v4's built-in toJSONSchema method to convert Zod schema to JSON Schema
    // This follows the project requirement to use Zod's native functionality
    const jsonSchema = z.toJSONSchema(schema);
    // The jsonSchema is already properly typed from Zod v4
    const typedSchema = jsonSchema as Record<string, unknown>;

    // Start with a basic description based on the type
    let description = getBasicTypeDescription(typedSchema);

    // Add examples for numeric types
    if (typedSchema['type'] === 'number') {
      description += ' (e.g., 42.5)';
    } else if (typedSchema['type'] === 'integer') {
      description += ' (e.g., 42)';
    }

    // Try to enhance array item descriptions
    if (typedSchema['type'] === 'array') {
      const items = typedSchema['items'] as Record<string, unknown> | undefined;
      if (items && !Array.isArray(items)) {
        // Set description based on type or description
        const itemType = items['type'];
        if (typeof itemType === 'string') {
          description = `An array of ${itemType} values`;

          // Use description from items if available
          if (items['description'] && typeof items['description'] === 'string') {
            description = `An array of ${items['description']}`;
          }
        }
      }
    } else if (typedSchema['type'] === 'object') {
      // Add property information when available
      const properties = typedSchema['properties'] as Record<string, unknown> | undefined;
      if (properties) {
        const propNames = Object.keys(properties);
        if (propNames.length > 0) {
          description += ` with ${propNames.length} ${propNames.length === 1 ? 'property' : 'properties'}`;
        }
      }
    }

    // Handle union types (anyOf)
    if (Array.isArray(typedSchema['anyOf']) && typedSchema['anyOf'].length > 0) {
      const unionOptions = typedSchema['anyOf'] as Record<string, unknown>[];
      const optionDescriptions = unionOptions.map(option => {
        const optionType = option['type'] as string;
        const optionDescription = option['description'] as string | undefined;
        
        // For objects, try to find discriminator information
        if (optionType === 'object') {
          const properties = option['properties'] as Record<string, Record<string, unknown>> | undefined;
          if (properties) {
            // Look for literal/const fields that might be discriminators
            const discriminatorInfo = Object.entries(properties).find(([_, propSchema]) => {
              return propSchema['const'] !== undefined;
            });
            
            if (discriminatorInfo) {
              const [fieldName, propSchema] = discriminatorInfo;
              const constValue = propSchema['const'] as string;
              return `${optionType} (when ${fieldName}="${constValue}")`;
            }
          }
        }
        
        if (optionDescription) {
          return `${optionType} (${optionDescription})`;
        }
        return optionType;
      });
      
      description = `One of: ${optionDescriptions.join(' | ')}`;
    }

    // Handle oneOf (alternative union syntax)
    if (Array.isArray(typedSchema['oneOf']) && typedSchema['oneOf'].length > 0) {
      const unionOptions = typedSchema['oneOf'] as Record<string, unknown>[];
      const optionDescriptions = unionOptions.map(option => {
        const optionType = option['type'] as string;
        const optionDescription = option['description'] as string | undefined;
        
        if (optionDescription) {
          return `${optionType} (${optionDescription})`;
        }
        return optionType;
      });
      
      description = `Exactly one of: ${optionDescriptions.join(' | ')}`;
    }

    // Handle record types (object with propertyNames and additionalProperties)
    if (typedSchema['type'] === 'object' && 
        typedSchema['propertyNames'] && 
        typedSchema['additionalProperties']) {
      const keyType = (typedSchema['propertyNames'] as Record<string, unknown>)['type'] as string;
      const valueType = (typedSchema['additionalProperties'] as Record<string, unknown>)['type'] as string;
      description = `Object where keys are ${keyType}s and values are ${valueType}s`;
    }

    // Handle enum values
    if (Array.isArray(typedSchema['enum']) && typedSchema['enum'].length > 0) {
      const enumDescription = getEnumDescription(typedSchema['enum'] as unknown[]);

      // If we have a meaningful type description already, add this as a constraint
      // Otherwise, replace the entire description
      if (description !== 'Value') {
        description += ` - ${enumDescription}`;
      } else {
        description = enumDescription;
      }
    }

    // Prioritize schema description from Zod if available
    if (typeof typedSchema['description'] === 'string' && typedSchema['description']) {
      const descriptionText = typedSchema['description'];
      if (description === 'Value') {
        description = descriptionText;
      } else {
        description = `${descriptionText} (${description})`;
      }
    } else if (typeof typedSchema['title'] === 'string' && typedSchema['title']) {
      // Use title as a fallback if no description is available
      if (description === 'Value') {
        description = typedSchema['title'];
      } else {
        description = `${typedSchema['title']} (${description})`;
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
      return 'A value matching the expected format';
    }
  }
}

/**
 * Generate a human-friendly description of a schema based on a hint
 */
export function generateSchemaInfoForHint(
  _functionName: string,
  hint: Hint,
): string {
  const effectiveArgs = hint.args;
  const effectiveReturns = hint.returns;

  const { examples, doc } = hint;

  let result = '';

  // Include docstring comment if provided
  if (doc) {
    result += `${doc}\n\n`;
  }

  // Generate schema info for arguments if available
  if (effectiveArgs) {
    try {
      const jsonSchema = z.toJSONSchema(effectiveArgs);
      const typedSchema = jsonSchema as Record<string, unknown>;

      if (typedSchema['type'] === 'object' && typedSchema['properties']) {
        const properties = typedSchema['properties'] as Record<string, Record<string, unknown>>;
        const required = Array.isArray(typedSchema['required']) ? typedSchema['required'] as string[] : [];
        
        result += 'Parameters:\n';

        for (const key of Object.keys(properties)) {
          const { isRequired, description } = extractPropertyInfo(properties, key, required);
          const requiredMark = isRequired ? ' (required)' : '';
          result += `- ${key}${requiredMark}: ${description}\n`;
        }
      } else {
        result += `Parameters: ${describeSchema(effectiveArgs)}\n`;
      }
    } catch (error) {
      console.warn(`Could not generate schema info for args: ${String(error)}`);
      result += `Parameters: ${describeSchema(effectiveArgs)}\n`;
    }
  }

  // Generate schema info for return value if available
  if (effectiveReturns) {
    try {
      const jsonSchema = z.toJSONSchema(effectiveReturns);
      const typedSchema = jsonSchema as Record<string, unknown>;
      
      if (typedSchema['type'] === 'object' && typedSchema['properties']) {
        // For objects, show detailed property information
        const properties = typedSchema['properties'] as Record<string, Record<string, unknown>>;
        const required = Array.isArray(typedSchema['required']) ? typedSchema['required'] as string[] : [];
        
        result += '\nReturns: An object with these properties:\n\n';
        
        for (const key of Object.keys(properties)) {
          const property = properties[key];
          
          // Check if this property is a tuple that needs special handling
          if (property && property['type'] === 'array' && property['prefixItems']) {
            const prefixItems = property['prefixItems'] as Record<string, unknown>[];
            const propertyDescription = property['description'] as string | undefined;
            
            let tupleDescription = `array with exactly ${prefixItems.length} elements`;
            if (propertyDescription) {
              tupleDescription += ` (${propertyDescription})`;
            }
            
            result += `- **${key}**: ${tupleDescription}\n`;
            
            // Show individual tuple elements following PROMPTS.md format
            prefixItems.forEach((item) => {
              const itemType = item['type'] as string || 'unknown';
              const itemDescription = item['description'] as string | undefined;
              
              if (itemDescription) {
                result += `  - ${itemType}: ${itemDescription}\n`;
              } else {
                result += `  - ${itemType}\n`;
              }
            });
          } else {
            // Regular property handling
            const { isRequired: _isRequired, description } = extractPropertyInfo(properties, key, required);
            result += `- **${key}**: ${description}\n`;
          }
        }
      } else if (typedSchema['type'] === 'array' && typedSchema['prefixItems']) {
        // For tuples, show detailed element information following PROMPTS.md format
        const prefixItems = typedSchema['prefixItems'] as Record<string, unknown>[];
        const schemaDescription = typedSchema['description'] as string | undefined;
        
        const tupleDescription = schemaDescription ? ` (${schemaDescription})` : '';
        result += `\nReturns: An array with exactly ${prefixItems.length} elements${tupleDescription}:\n\n`;
        
        prefixItems.forEach((item) => {
          const itemType = item['type'] as string || 'unknown';
          const itemDescription = item['description'] as string | undefined;
          
          if (itemDescription) {
            result += `- ${itemType}: ${itemDescription}\n`;
          } else {
            result += `- ${itemType}\n`;
          }
        });
      } else {
        // For non-objects, use the basic description
        result += `\nReturns: ${describeSchema(effectiveReturns)}\n`;
      }
    } catch (error) {
      console.warn(`Could not generate schema info for returns: ${String(error)}`);
    }
  }
          
  // Add examples if available
  if (examples?.length) {
    result += '\nExamples:\n';
    examples.forEach((example: Example, index) => {
      result += `\nExample ${index + 1}:\n`;
      result += `Input: ${JSON.stringify(example.args, null, 2)}\n`;
      result += `Output: ${JSON.stringify(example.returns, null, 2)}\n`;
    });
  }

  return result;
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

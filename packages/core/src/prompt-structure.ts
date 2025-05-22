import type { JSONSchema } from 'zod/v4/core';

import { formatExampleInNaturalLanguage } from './schema-description.ts';
import type { Example } from './types.ts';

type SomeSchema = JSONSchema.Schema;

/**
 * Base interface for all prompt sections
 */
export interface PromptSection {
  readonly type: string;
  render(): string;
}

/**
 * Section for descriptive text in the prompt
 */
export class DescriptionSection implements PromptSection {
  /**
   * Creates a description section
   */
  static create(content: string): DescriptionSection {
    return new DescriptionSection(content);
  }

  readonly type = 'description';
  #content: string;

  private constructor(content: string) {
    this.#content = content;
  }

  get content(): string {
    return this.#content;
  }

  render(): string {
    return `Description: ${this.#content}\n\n`;
  }
}

/**
 * Section for schema format information
 */
export class SchemaFormatSection implements PromptSection {
  /**
   * Creates a schema format section with improved constraint formatting
   */
  static create(typeDescription: string, constraints?: string[]): SchemaFormatSection {
    return new SchemaFormatSection(typeDescription, constraints ?? []);
  }

  readonly type = 'schemaFormat';
  #typeDescription: string;
  #constraints?: string[];

  private constructor(typeDescription: string, constraints: string[]) {
    this.#typeDescription = typeDescription;
    this.#constraints = constraints;
  }

  get typeDescription(): string {
    return this.#typeDescription;
  }

  get constraints(): string[] | undefined {
    return this.#constraints;
  }

  render(): string {
    let rendered = `## Expected response format\n\n- ${this.#typeDescription}`;

    // Format constraints in a more readable way
    if (this.#constraints && this.#constraints.length > 0) {
      if (this.#constraints.length === 1) {
        rendered += ` with ${this.#constraints[0]}`;
      } else {
        rendered += ` with the following constraints:\n`;
        this.#constraints.forEach((constraint) => {
          rendered += `  - ${constraint}\n`;
        });
      }
    }

    return rendered;
  }
}

/**
 * Creates a schema format section with improved constraint formatting
 * @deprecated Use SchemaFormatSection.create() instead
 */
export function createSchemaFormatSection(
  typeDescription: string,
  constraints?: string[],
): SchemaFormatSection {
  return SchemaFormatSection.create(typeDescription, constraints);
}

/**
 * Property information for object schemas
 */
export interface PropertyInfo {
  name: string;
  type: string;
  description: string | undefined;
  constraints: string[] | undefined;
  required: boolean | undefined;
}

/**
 * Section for property descriptions
 */
export class PropertiesSection implements PromptSection {
  /**
   * Creates a properties section with well-structured property information
   * for better LLM understanding and processing
   */
  static create(properties: PropertyInfo[]): PropertiesSection {
    return new PropertiesSection(properties);
  }

  readonly type = 'properties';
  #properties: PropertyInfo[];

  private constructor(properties: PropertyInfo[]) {
    this.#properties = properties;
  }

  get properties(): PropertyInfo[] {
    return this.#properties;
  }

  render(): string {
    if (this.#properties.length === 0) {
      return '';
    }

    // Sort properties with required ones first
    const sortedProperties = [...this.#properties].sort((a, b) => {
      // Required properties come first
      if (a.required && !b.required) return -1;
      if (!a.required && b.required) return 1;
      // Otherwise sort alphabetically
      return a.name.localeCompare(b.name);
    });

    const renderedProperties = sortedProperties
      .map((p) => {
        // Format the property name and type
        const requiredMark = p.required ? '* ' : ''; // Add asterisk for required properties
        let propStr = `${requiredMark}**${p.name}**: ${p.type}`;

        // Add indented description if available
        if (p.description) {
          propStr += `\n  ${p.description}`;
        }

        // Handle constraints for better readability
        const constraints: string[] = [];
        if (p.constraints && p.constraints.length > 0) {
          constraints.push(...p.constraints);
        }

        // Only add 'required' to constraints list if it's not already marked with asterisk
        // and we're not using the indented format below
        if (p.required && constraints.length > 0) {
          constraints.push('required');
        }

        // Format constraints as a sub-list when there are multiple
        if (constraints.length > 0) {
          if (constraints.length === 1) {
            propStr += `\n  Constraint: ${constraints[0]}`;
          } else {
            propStr += `\n  Constraints:`;
            constraints.forEach((constraint) => {
              propStr += `\n    - ${constraint}`;
            });
          }
        }

        return `- ${propStr}`;
      })
      .join('\n\n'); // Add extra spacing between properties for readability

    // Add a legend for the required property marking
    const legend = sortedProperties.some((p) => p.required)
      ? '\n(* indicates required properties)\n'
      : '';

    return `\n\n### Properties${legend}\n\n${renderedProperties}`;
  }
}

/**
 * Section for example usage
 */
export class ExamplesSection implements PromptSection {
  /**
   * Creates an examples section
   */
  static create(functionName: string, examples: Example[]): ExamplesSection {
    return new ExamplesSection(functionName, examples);
  }

  readonly type = 'examples';
  #functionName: string;
  #examples: Example[];

  private constructor(functionName: string, examples: Example[]) {
    this.#functionName = functionName;
    this.#examples = examples;
  }

  get functionName(): string {
    return this.#functionName;
  }

  get examples(): Example[] {
    return this.#examples;
  }

  render(): string {
    if (this.#examples.length === 0) {
      return '';
    }

    let rendered = '\n\n## Example';

    if (this.#examples.length > 1) {
      rendered += 's';
    }

    // Add each example
    this.#examples.forEach((example) => {
      rendered += '\n' + formatExampleInNaturalLanguage(this.#functionName, example);
    });

    return rendered;
  }
}

/**
 * Complete prompt structure containing all sections
 */
export class PromptStructure {
  /**
   * Creates a prompt structure from sections
   */
  static create(sections: PromptSection[]): PromptStructure {
    return new PromptStructure(sections);
  }

  #sections: PromptSection[];

  private constructor(sections: PromptSection[]) {
    this.#sections = sections;
  }

  get sections(): PromptSection[] {
    return this.#sections;
  }

  /**
   * Renders the complete prompt structure into a string
   */
  render(): string {
    return this.#sections.map((section) => section.render()).join('');
  }
}

/**
 * Extracts property information from a schema object
 */
export function extractPropertyInfo(
  name: string,
  schema: SomeSchema,
  required = false,
): PropertyInfo {
  // Handle potential schema type issues with safe type assertions
  // Type guard to validate schema is an object and not null
  const isValidSchema = (val: unknown): val is Record<string, unknown> =>
    typeof val === 'object' && val !== null;

  const type = isValidSchema(schema) && 'type' in schema ? String(schema.type) : 'unknown';
  const description =
    isValidSchema(schema) && 'description' in schema ? String(schema.description) : undefined;

  return {
    name,
    type,
    description,
    constraints: extractConstraints(schema),
    required,
  };
}

/**
 * Extracts constraints from a schema
 */
/**
 * Safely extracts constraints from a schema with proper type checking
 */
function extractConstraints(schema: SomeSchema): string[] {
  const constraints: string[] = [];

  // Type guard to validate schema is an object and not null
  const isValidSchema = (val: unknown): val is Record<string, unknown> =>
    typeof val === 'object' && val !== null;

  if (!isValidSchema(schema)) return constraints;

  // Safe type checking for schema properties
  const type = 'type' in schema ? schema.type : undefined;

  // Helper to safely format values for display
  const formatValue = (value: unknown): string => {
    if (value === undefined || value === null) return 'undefined';
    if (typeof value === 'string') return value;
    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    try {
      // Use JSON.stringify for objects/arrays to get proper representation
      return JSON.stringify(value);
    } catch {
      // As a last resort, use a default message rather than default stringification
      return '[complex value]';
    }
  };

  if (type === 'string') {
    if ('minLength' in schema && schema.minLength !== undefined) {
      constraints.push(`min: ${formatValue(schema.minLength)}`);
    }
    if ('maxLength' in schema && schema.maxLength !== undefined) {
      constraints.push(`max: ${formatValue(schema.maxLength)}`);
    }
    if ('pattern' in schema && schema.pattern !== undefined) {
      constraints.push(`pattern: ${formatValue(schema.pattern)}`);
    }
    if ('enum' in schema && Array.isArray(schema.enum)) {
      const enumValues = schema.enum.map((v) => formatValue(v)).join(', ');
      constraints.push(`one of: ${enumValues}`);
    }
  } else if (type === 'number' || type === 'integer') {
    if ('minimum' in schema && schema.minimum !== undefined) {
      constraints.push(`min: ${formatValue(schema.minimum)}`);
    }
    if ('maximum' in schema && schema.maximum !== undefined) {
      constraints.push(`max: ${formatValue(schema.maximum)}`);
    }
    if ('multipleOf' in schema && schema.multipleOf !== undefined) {
      constraints.push(`multiple of: ${formatValue(schema.multipleOf)}`);
    }
  } else if (type === 'array') {
    if ('minItems' in schema && schema.minItems !== undefined) {
      constraints.push(`min items: ${formatValue(schema.minItems)}`);
    }
    if ('maxItems' in schema && schema.maxItems !== undefined) {
      constraints.push(`max items: ${formatValue(schema.maxItems)}`);
    }
  }

  return constraints;
}

import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { zodToJsonSchema } from 'zod-to-json-schema';

/**
 * Extract basic type description from a JSON schema
 * This is a simplified version of the logic in llm.ts
 */
function getBasicTypeDescription(schemaObj: Record<string, unknown>): string {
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

/**
 * Extract property constraints for tests
 * Simplified version to test the property constraints extraction logic
 */
function getPropertyConstraints(propSchema: Record<string, unknown>): string[] {
  const constraints: string[] = [];
  
  // Type is already checked by the function signature, so no need for this check
  if (!propSchema) {
    return constraints;
  }
  
  const propType = typeof propSchema['type'] === 'string' ? propSchema['type'] : undefined;
  
  if (propType === 'string') {
    if (typeof propSchema['minLength'] === 'number') {
      constraints.push(`min: ${propSchema['minLength']}`);
    }
    
    if (typeof propSchema['maxLength'] === 'number') {
      constraints.push(`max: ${propSchema['maxLength']}`);
    }
    
    if (typeof propSchema['pattern'] === 'string') {
      constraints.push(`pattern: ${propSchema['pattern']}`);
    }
    
    if (Array.isArray(propSchema['enum'])) {
      const enumValues = propSchema['enum'];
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
    if (typeof propSchema['minItems'] === 'number') {
      constraints.push(`min items: ${propSchema['minItems']}`);
    }
    
    if (typeof propSchema['maxItems'] === 'number') {
      constraints.push(`max items: ${propSchema['maxItems']}`);
    }
  } else if (propType === 'number' || propType === 'integer') {
    if (typeof propSchema['minimum'] === 'number') {
      constraints.push(`min: ${propSchema['minimum']}`);
    }
    
    if (typeof propSchema['maximum'] === 'number') {
      constraints.push(`max: ${propSchema['maximum']}`);
    }
  }
  
  return constraints;
}

/**
 * Format property with its constraints
 */
function formatPropertyWithConstraints(
  propName: string, 
  propType: string, 
  propDesc: string | undefined,
  constraints: string[]
): string {
  let result = `${propName}: ${propType}`;
  
  if (propDesc) {
    result += ` (${propDesc})`;
  }
  
  if (constraints.length > 0) {
    result += ` [${constraints.join(', ')}]`;
  }
  
  return result;
}

describe('Schema Description', () => {
  it('should describe a simple string schema with constraints', () => {
    const schema = z.string().min(5).max(100).describe('A constrained string');
    const jsonSchema = zodToJsonSchema(schema, { $refStrategy: 'none' });
    
    // Use our direct functions to get the constraints
    const schemaObj = jsonSchema as Record<string, unknown>;
    const constraints = getPropertyConstraints(schemaObj);
    
    // Test the complete constraints array
    expect(constraints).toEqual(['min: 5', 'max: 100']);
    
    // Format a complete property string as it would appear in the LLM prompt
    const formatted = formatPropertyWithConstraints(
      'message', 
      'string', 
      'A constrained string',
      constraints
    );
    
    // Verify the exact complete string
    expect(formatted).toBe('message: string (A constrained string) [min: 5, max: 100]');
    
    // Check the basic type description
    const typeDesc = getBasicTypeDescription(schemaObj);
    expect(typeDesc).toBe('A string value');
  });
  
  it('should describe enum values appropriately', () => {
    const schema = z.enum(['low', 'medium', 'high']).describe('Priority level');
    const jsonSchema = zodToJsonSchema(schema, { $refStrategy: 'none' });
    
    const schemaObj = jsonSchema as Record<string, unknown>;
    const constraints = getPropertyConstraints(schemaObj);
    
    // Check the exact constraints array
    expect(constraints).toEqual(['one of: "low", "medium", "high"']);
    
    // Format a complete property string as it would appear in the LLM prompt
    const formatted = formatPropertyWithConstraints(
      'priority', 
      'string', 
      'Priority level',
      constraints
    );
    
    // Verify the exact complete formatted string
    expect(formatted).toBe('priority: string (Priority level) [one of: "low", "medium", "high"]');
  });
  
  it('should format property with constraints in the expected format', () => {
    const propName = 'age';
    const propType = 'number';
    const propDesc = 'User age';
    const constraints = ['min: 18', 'max: 120'];
    
    const formatted = formatPropertyWithConstraints(propName, propType, propDesc, constraints);
    
    expect(formatted).toBe('age: number (User age) [min: 18, max: 120]');
  });
  
  it('should handle array constraints', () => {
    const schema = z.array(z.string()).min(1).max(5).describe('Tags');
    const jsonSchema = zodToJsonSchema(schema, { $refStrategy: 'none' });
    
    const schemaObj = jsonSchema as Record<string, unknown>;
    const constraints = getPropertyConstraints(schemaObj);
    
    // Check the exact constraints array
    expect(constraints).toEqual(['min items: 1', 'max items: 5']);
    
    // Format a complete property string as it would appear in the LLM prompt
    const formatted = formatPropertyWithConstraints(
      'tags', 
      'array', 
      'Tags',
      constraints
    );
    
    // Verify the exact complete formatted string
    expect(formatted).toBe('tags: array (Tags) [min items: 1, max items: 5]');
  });
  
  it('should properly format complex object schemas with nested properties', () => {
    const schema = z.object({
      name: z.string().min(3).max(50).describe('User name'),
      age: z.number().min(18).describe('User age'),
      tags: z.array(z.string()).min(1).max(5).describe('User interests')
    }).describe('User profile');
    
    const jsonSchema = zodToJsonSchema(schema, { $refStrategy: 'none' }) as Record<string, unknown>;
    
    // Check that the object has properties
    expect(jsonSchema['type']).toBe('object');
    expect(jsonSchema['properties']).toBeDefined();
    
    // Check individual properties - this would normally be done by the describeZodSchema function
    const properties = jsonSchema['properties'] as Record<string, unknown>;
    
    // Check name property constraints and format
    const nameConstraints = getPropertyConstraints(properties['name'] as Record<string, unknown>);
    expect(nameConstraints).toEqual(['min: 3', 'max: 50']);
    
    const nameFormatted = formatPropertyWithConstraints(
      'name', 
      'string', 
      'User name',
      nameConstraints
    );
    expect(nameFormatted).toBe('name: string (User name) [min: 3, max: 50]');
    
    // Check age property constraints and format
    const ageConstraints = getPropertyConstraints(properties['age'] as Record<string, unknown>);
    expect(ageConstraints).toEqual(['min: 18']);
    
    const ageFormatted = formatPropertyWithConstraints(
      'age', 
      'number', 
      'User age',
      ageConstraints
    );
    expect(ageFormatted).toBe('age: number (User age) [min: 18]');
    
    // Check tags property constraints and format
    const tagsConstraints = getPropertyConstraints(properties['tags'] as Record<string, unknown>);
    expect(tagsConstraints).toEqual(['min items: 1', 'max items: 5']);
    
    const tagsFormatted = formatPropertyWithConstraints(
      'tags', 
      'array', 
      'User interests',
      tagsConstraints
    );
    expect(tagsFormatted).toBe('tags: array (User interests) [min items: 1, max items: 5]');
    
    // This simulates what a complete property list might look like in the schema description
    const completePropertyList = [
      nameFormatted,
      ageFormatted,
      tagsFormatted
    ].join('\n');
    
    // Test the complete formatted output for all properties
    const expectedOutput = 
      'name: string (User name) [min: 3, max: 50]\n' +
      'age: number (User age) [min: 18]\n' +
      'tags: array (User interests) [min items: 1, max items: 5]';
      
    expect(completePropertyList).toBe(expectedOutput);
  });
});

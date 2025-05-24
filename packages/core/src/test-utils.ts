/**
 * Test utilities for prompt structure testing
 */

import type { Example } from './types.ts';

/**
 * Normalizes whitespace and line endings for consistent comparison
 */
export function normalizeOutput(text: string): string {
  return text
    .trim()
    .replace(/\r\n/g, '\n')
    .replace(/\s+$/gm, '') // Remove trailing spaces
    .replace(/\n{3,}/g, '\n\n'); // Normalize multiple newlines to double
}

/**
 * Creates a matcher for full output comparison with clear diff on failure
 */
export function expectOutput(actual: string): { toEqual: (expected: string) => void; toMatchTemplate: (template: string, values?: Record<string, string>) => void } {
  return {
    toEqual(expected: string) {
      const normalizedActual = normalizeOutput(actual);
      const normalizedExpected = normalizeOutput(expected);
      
      if (normalizedActual !== normalizedExpected) {
        // Create a helpful error message showing the difference
        const actualLines = normalizedActual.split('\n');
        const expectedLines = normalizedExpected.split('\n');
        const maxLines = Math.max(actualLines.length, expectedLines.length);
        
        let diffMessage = '\n\nExpected output to match:\n';
        diffMessage += '=' .repeat(50) + '\n';
        diffMessage += normalizedExpected;
        diffMessage += '\n' + '='.repeat(50) + '\n';
        diffMessage += 'But received:\n';
        diffMessage += '-'.repeat(50) + '\n';
        diffMessage += normalizedActual;
        diffMessage += '\n' + '-'.repeat(50) + '\n';
        
        // Add line-by-line diff for easier debugging
        diffMessage += '\nLine-by-line differences:\n';
        for (let i = 0; i < maxLines; i++) {
          const actualLine = actualLines[i] ?? '<missing>';
          const expectedLine = expectedLines[i] ?? '<missing>';
          
          if (actualLine !== expectedLine) {
            diffMessage += `Line ${i + 1}:\n`;
            diffMessage += `  Expected: "${expectedLine}"\n`;
            diffMessage += `  Actual  : "${actualLine}"\n\n`;
          }
        }
        
        throw new Error(diffMessage);
      }
    },
    
    toMatchTemplate(template: string, values: Record<string, string> = {}) {
      // Simple template replacement for dynamic values
      let expected = template;
      for (const [key, value] of Object.entries(values)) {
        expected = expected.replace(new RegExp(`{{${key}}}`, 'g'), value);
      }
      
      this.toEqual(expected);
    }
  };
}

/**
 * Helper to create expected output templates with placeholders
 */
export function template(strings: TemplateStringsArray, ...values: (string | number)[]): string {
  return strings.reduce((result, string, i) => {
    return result + string + String(values[i] ?? '');
  }, '');
}

/**
 * Common test fixtures for reuse across tests
 */
export const fixtures = {
  sampleProperty: {
    name: 'testProp',
    type: 'string',
    description: 'A test property',
    constraints: ['min: 5'],
    required: true,
  },
  
  sampleExample: {
    args: ['test input'],
    returns: { result: 'test output' },
  } as Example,
  
  multipleProperties: [
    {
      name: 'requiredProp',
      type: 'number', 
      description: 'A required property',
      constraints: ['min: 0', 'max: 100'],
      required: true,
    },
    {
      name: 'optionalProp',
      type: 'string',
      description: 'An optional property', 
      constraints: [],
      required: false,
    },
  ],
};
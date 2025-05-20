/**
 * Example demonstrating the loom template literal API for Chain of Code
 *
 * This shows how to use the template literal approach with proper QuickJS sandboxing
 * for executing dynamic code safely.
 */

import { z } from 'zod';

import { direct, loom } from '../src/index.ts';

/**
 * Main function that demonstrates the template literal API
 */
async function main(): Promise<void> {
  console.info('LLM Template Literal API Example\n');

  try {
    // Example 1: Basic text generation with a placeholder
    console.info('Example 1: Basic text generation');

    // First, register a direct function for text generation
    direct<string>('generateText', {
      doc: 'Generate text based on the provided prompt',
      schema: z.string(),
      examples: [
        {
          args: ['Write a brief explanation of QuickJS'],
          returns:
            'QuickJS is a lightweight JavaScript engine developed by Fabrice Bellard. It is designed to be small, fast, and easily embeddable into other applications.',
        },
      ],
    });

    // Define a placeholder function name that will be replaced with the actual implementation
    function generateText(..._args: unknown[]): unknown {
      // This is just a placeholder - the actual implementation is registered with direct()
      return '';
    }

    // Use the loom template literal to run code in the QuickJS sandbox
    // This runs the code inside the QuickJS sandbox for security
    const result1 = await loom({
      placeholders: [generateText],
      debug: true,
    })`
      // Directly return the placeholder call
      // This is the simplest form that works with QuickJS
      generateText('Write a single sentence explaining what QuickJS is.');
    `;

    console.info(`Result: "${String(result1)}"\n`);

    // Example 2: Using context with a collection
    console.info('Example 2: Using context with a collection');

    // Register another placeholder for answering questions
    direct<string>('answerQuestion', {
      doc: 'Answer a specific question with concise, accurate information',
      schema: z.string(),
      examples: [
        {
          args: ['What is TypeScript?'],
          returns:
            'TypeScript is a strongly typed programming language that builds on JavaScript, adding static type definitions.',
        },
      ],
    });

    // Define the placeholder function
    function answerQuestion(..._args: unknown[]): unknown {
      return '';
    }

    // Define some data to process
    const questions = [
      'What is the difference between let and const in JavaScript?',
      'How does promise chaining work?',
      'What are the benefits of TypeScript?',
    ];

    // Process multiple items using the template literal API
    // Running in the QuickJS sandbox for security
    const result2 = await loom({
      placeholders: [answerQuestion],
      context: { questions },
    })`
      // This code runs in the QuickJS sandbox with access to the questions array
      
      // When working with QuickJS and the template API, the most reliable approach
      // is to return the placeholder call directly as the result of the script
      // The QuickJS runtime is designed to detect and process these direct placeholder calls
      
      // Just return the placeholder call directly
      answerQuestion(questions[0]);
      
      // NOTE: For processing multiple items, the best approach is to:
      // 1. Make multiple separate calls to loom() from the outer JavaScript environment
      // 2. Process items sequentially, one at a time
      // 3. Combine results outside of QuickJS
    `;

    // Display the results
    console.info('Results:');
    // For the simplified example, we're only handling a single string result
    if (result2) {
      console.info(`Answer: ${typeof result2 === 'string' ? result2 : JSON.stringify(result2)}`);
    } else {
      console.info('No results returned (undefined)');
    }

    console.info('\nAll examples completed successfully!');
  } catch (error) {
    console.error('Error:', error);
  }
}

// Run the examples
main().catch(console.error);

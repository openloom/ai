/**
 * Example showing the ergonomic template literal API for Chain of Code
 * 
 * This demonstrates how to use the loom template literal function to interact with
 * LLMs using a more natural JavaScript syntax.
 */

import { z } from 'zod';

import { direct, loom } from '../src/index.ts';

/**
 * Main function to demonstrate the loom template literal API
 */
async function main(): Promise<void> {
  console.info('LLM Template Literal API Example\n');
  
  try {
    // Example 1: Basic text generation
    console.info('Example 1: Basic text generation');
    
    // Define a named function that we'll use as a placeholder
    // The name of this function is important for the loom API
    function generateText(..._args: unknown[]): unknown {
      // This function is purely for the name and type
      // It will never actually be called - just used as a placeholder
      return '';
    }
    
    // Register the placeholder with the actual implementation
    direct<string>('generateText', {
      doc: 'Generate text based on the provided prompt',
      schema: z.string(),
      examples: [
        {
          args: ['Write a haiku about programming'],
          returns: 'Fingers on keyboard\nLogic flows through my mind now\nBugs appear, then gone'
        }
      ]
    });
    
    // Use the loom template literal API to execute JavaScript with the placeholder
    const result1 = await loom({ placeholders: [generateText] })`
      // Define the prompt for text generation
      const prompt = 'Write a single sentence explaining what QuickJS is.';
      
      // Return the result of calling the placeholder
      return generateText(prompt);
    `;
    
    console.info(`Result: "${String(result1)}"\n`);
    
    // Example 2: Using context with a collection
    console.info('Example 2: Using context with a collection');
    
    // Define another named function for answering questions
    function answerQuestion(..._args: unknown[]): unknown {
      // This function is purely for the name and type
      // It will never actually be called - just used as a placeholder
      return '';
    }
    
    // Register the placeholder with the actual implementation
    direct<string>('answerQuestion', {
      doc: 'Answer a specific question accurately and concisely',
      schema: z.string(),
      examples: [
        {
          args: ['What is the capital of France?'],
          returns: 'The capital of France is Paris.'
        }
      ]
    });
    
    // Define some items to process
    const questions = [
      'What is TypeScript?',
      'How does JavaScript handle asynchronous operations?',
      'What are the benefits of functional programming?'
    ];
    
    // Use loom with context to process multiple items
    const result2 = await loom({ 
      context: { questions },
      placeholders: [answerQuestion] 
    })`
      // Process each question and get an answer
      const answers = await Promise.all(
        questions.map(question => answerQuestion(question))
      );
      
      // Return an array of question/answer pairs
      return questions.map((question, index) => ({
        question,
        answer: answers[index]
      }));
    `;
    
    // Display the results
    console.info('Results:');
    const pairs = result2 as { question: string; answer: string }[];
    pairs.forEach(({ question, answer }, index) => {
      console.info(`\nQ${String(index+1)}: ${question}`);
      console.info(`A${String(index+1)}: ${answer}`);
    });
    
    console.info('\nAll examples completed successfully!');
  } catch (error) {
    console.error('Error:', error);
  }
}

// Run the examples
main().catch(console.error);

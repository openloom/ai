/**
 * Hello World example for Chain of Code
 * 
 * This demonstrates the use of placeholders to generate a greeting message
 * via an LLM call at runtime.
 */

import { z } from 'zod';

import { placeholder } from '../src/placeholder.ts';

// Define a schema for the greeting response
const GreetingSchema = z.object({
  greeting: z.string(),
  message: z.string(),
});

// Create a placeholder function for generating a greeting
const generateGreeting = placeholder('generateGreeting', {
  description: 'Generate a friendly greeting message',
  schema: GreetingSchema,
  examples: [
    {
      greeting: 'Hello',
      message: 'Welcome to Chain of Code!',
    },
  ],
});

// Main function that uses the placeholder
async function main() {
  console.log('Asking the LLM to generate a greeting...');

  // Call the placeholder function which will be resolved by the LLM
  const result = await generateGreeting('world');

  console.log(`${result.greeting}, ${result.message}`);

  return {
    success: true,
    result,
  };
}

// Export the main function as default
export default main();

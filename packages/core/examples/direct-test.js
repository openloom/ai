/**
 * Direct test of our LLM functionality without QuickJS
 * This helps us verify our core functionality works
 */

import { z } from 'zod';

import { callLLM } from '../src/llm.ts';

// Define a schema for the greeting response
const GreetingSchema = z.object({
  greeting: z.string(),
  message: z.string(),
});

async function main() {
  console.log('Running direct LLM test without QuickJS...');
  console.log('-'.repeat(50));

  try {
    // Call the LLM directly
    const result = await callLLM(
      'generateGreeting',
      ['world'],
      {
        schema: GreetingSchema,
        description: 'Generate a friendly greeting message',
        examples: [
          {
            greeting: 'Hello',
            message: 'Welcome to Chain of Code!',
          },
        ],
      },
      {
        model: process.env.OPENLOOM_MODEL || 'mistral',
        temperature: 0.7,
        maxTokens: 1024,
      },
    );

    console.log(`${result.greeting}, ${result.message}`);
    console.log('-'.repeat(50));
    console.log('Success! The LLM integration is working properly.');
    console.log('Result:', result);
  } catch (error) {
    console.error('Error calling LLM:', error);
    process.exit(1);
  }
}

// Run the test
main().catch(console.error);

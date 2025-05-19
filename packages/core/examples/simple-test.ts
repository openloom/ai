// External dependencies
import { z } from 'zod';

// Internal dependencies
import { placeholder, listPlaceholders } from '../src/placeholder.ts';
import { runQuickJsModule } from '../src/runtime.ts';

// Register all the placeholders we'll use in our example

// Register placeholders with metadata for better LLM interaction
// These don't need to be assigned to variables since we're registering them globally

// 1. Text generation placeholder with enhanced schema
placeholder<string>('generateText', {
  doc: 'Generates a short text response based on a prompt',
  // Add meaningful description to the schema
  schema: z
    .string()
    .min(10, 'Response should be at least 10 characters long')
    .max(500, 'Keep the response concise, under 500 characters')
    .describe("A thoughtful, factual response to the user's prompt"),
  examples: [
    {
      args: ['Tell me a fun fact'],
      returns:
        'The shortest war in history was between Britain and Zanzibar in 1896, lasting only 38 minutes.',
    },
  ],
});

// 2. Enhanced calculation placeholder
placeholder<string>('calculate', {
  doc: 'Performs a simple calculation described in text',
  schema: z
    .string()
    .regex(/^-?\d+(\.\d+)?$/, 'Must be a valid number representation')
    .describe('The numerical result of the calculation as a string'),
  examples: [
    { args: ['What is 2 + 2?'], returns: '4' },
    { args: ['Calculate 15% of 80'], returns: '12' },
  ],
});

// 3. Complex object placeholder with advanced schema constraints
// Define using a regular type since we don't have defaults anymore
placeholder<{ title: string; content: string; tags: string[]; priority: string; status: string }>(
  'generateNote',
  {
    doc: 'Creates a structured note with title, content, tags, and metadata',
    schema: z
      .object({
        title: z.string().min(3).max(100).describe('A concise, descriptive title'),
        content: z.string().min(10).max(1000).describe('The main body of the note'),
        tags: z.array(z.string()).min(1).max(5).describe('Relevant keywords for categorization'),
        priority: z.enum(['high', 'medium', 'low']).describe('The importance level of this note'),
        status: z
          .enum(['draft', 'review', 'published', 'archived'])
          .describe('Current workflow status'),
      })
      .describe('A structured note object with title, content, tags, and metadata'),
    examples: [
      {
        args: ['Create a note about TypeScript'],
        returns: {
          title: 'TypeScript Basics',
          content:
            'TypeScript is a strongly typed programming language that builds on JavaScript, providing better tooling at any scale.',
          tags: ['programming', 'javascript', 'types'],
          priority: 'medium',
          status: 'published',
        },
      },
    ],
  },
);

// This function prints all registered placeholders for debugging
function printRegisteredPlaceholders(): void {
  const placeholders = listPlaceholders();
  console.info(`Registered ${String(placeholders.length)} placeholders:`);
  placeholders.forEach((p) => {
    console.info(` - ${p.name}: ${p.hint.doc ?? '[No description]'}`);
  });
  console.info('');
}

async function runTest(): Promise<void> {
  try {
    // Print all registered placeholders before running tests
    printRegisteredPlaceholders();

    console.info('Running placeholder example with text generation...');

    // Execute the JS code with placeholder support
    // Using a simpler text generation example that's more likely to work with the LLM
    const result = await runQuickJsModule(
      `
      // Use a simple function that returns a placeholder directly
      (function() {
        console.log('Creating placeholder for text generation...');
        
        // Define the prompt for the LLM
        const prompt = 'Write a single sentence explaining what QuickJS is.';
        
        // Return the placeholder call directly
        return placeholder('generateText')(prompt);
      })();
    `,
      {
        // Enable debug logging to see the full prompt and response
        debug: true,
      },
    );

    console.info('Test completed successfully!');
    console.info('Final result:', result);

    // Run a second example with a different placeholder
    console.info('\nRunning a second example with calculations...');
    const calcResult = await runQuickJsModule(
      `
      (function() {
        // Ask the LLM to perform a calculation
        console.log('Creating placeholder for calculation...');
        return placeholder('calculate')('What is 2 + 3?');
      })();
    `,
      {
        // Optional: provide model configuration for better calculation results
        temperature: 0.3, // Lower temperature for more deterministic responses
        maxTokens: 100,
        debug: true, // Enable debug logging to see prompt and response
      },
    );

    console.info('Calculation result:', calcResult);

    // Run a third example with a complex object schema
    console.info('\nRunning a third example with structured note generation...');
    const noteResult = await runQuickJsModule(
      `
      (function() {
        console.log('Creating placeholder for note generation...');
        
        // Generate a structured note about AI
        return placeholder('generateNote')('Create a note about AI ethics');
      })();
    `,
      {
        temperature: 0.7,
        maxTokens: 300,
        debug: true,
      },
    );

    console.info('Generated note:', JSON.stringify(noteResult, null, 2));
  } catch (error) {
    console.error('Test failed:', error instanceof Error ? error.message : String(error));
    console.error('Stack:', error instanceof Error ? error.stack : 'No stack available');
  }
}

runTest().catch(console.error);

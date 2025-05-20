import { z } from 'zod';

import { direct } from '../src/direct-api.ts';

// ----------------
// APPROACH 1: Using named placeholder functions
// ----------------

// Define the placeholders with the same schema as in simple-test.ts
const generateText = direct<string>('generateText', {
  doc: 'Generates a short text response based on a prompt',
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

const calculate = direct<string>('calculate', {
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

const generateNote = direct<{
  title: string;
  content: string;
  tags: string[];
  priority: string;
  status: string;
}>('generateNote', {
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
});

// ----------------
// APPROACH 2: Using the withLLM function for one-off tasks
// ----------------

async function main(): Promise<void> {
  try {
    console.info('--- Direct API Example ---\n');

    // Example 1: Using the direct function
    console.info('Example 1: Text generation with direct function');
    const prompt = 'Write a single sentence explaining what QuickJS is.';
    console.info(`Prompt: "${prompt}"`);

    const textResult = await generateText(prompt);
    console.info(`Result: "${textResult}"\n`);

    // Example 2: Calculation
    console.info('Example 2: Calculation with direct function');
    const calcPrompt = 'What is 42 * 1.5?';
    console.info(`Prompt: "${calcPrompt}"`);

    const calcResult = await calculate(calcPrompt);
    console.info(`Result: "${calcResult}"\n`);

    // Example 3: Structured data
    console.info('Example 3: Structured note generation');
    const notePrompt = 'Create a note about AI ethics';
    console.info(`Prompt: "${notePrompt}"`);

    const noteResult = await generateNote(notePrompt);
    console.info('Result:');
    console.info(JSON.stringify(noteResult, null, 2));
    console.info();

    // Example 4: Direct text generation with specific instructions
    console.info('Example 4: Direct text summarization');
    
    // A simpler approach - use direct text generation
    const text = `
      Artificial intelligence (AI) has made significant progress in recent years,
      with models like GPT-4 and Claude demonstrating impressive capabilities in
      natural language understanding and generation. These advances have led to
      widespread adoption of AI in various domains, from content creation to
      customer service. However, concerns about bias, privacy, and the potential
      for misuse continue to shape discussions around responsible AI development.
    `;
    
    // Create a direct function for text summarization
    const summarizer = direct<string>('summarizeText', {
      doc: 'Summarize the provided text in one or two sentences.',
      schema: z.string().max(200).describe('A concise summary of the text'),
      examples: [
        {
          args: ['AI tools can help programmers write better code faster.'],
          returns: 'AI tools enhance programmer productivity and code quality.'
        }
      ]
    });
    
    const summaryResult = await summarizer(text);
      
    console.info(`Result: "${summaryResult}"\n`);

    console.info('All examples completed successfully!');
  } catch (error) {
    console.error('Error:', error instanceof Error ? error.message : String(error));
  }
}

// No longer needed since we're using the direct API approach

// Run the examples
main().catch(console.error);

/**
 * Example demonstrating the simplified QuickJS runtime
 *
 * This shows how to run code in a QuickJS sandbox with context and promise handling.
 */

import { z } from '../src/placeholder.ts';
import { runScript } from '../src/simple-runtime.ts';

async function main(): Promise<void> {
  console.info('Simple QuickJS Runtime Example\n');

  // await runScript(
  //   /*js*/ `
  //   features.map(f => $placeholder('synonym', f));
  // `,
  //   {
  //     context: { features: ['small', 'fast', 'embeddable'] },
  //     placeholders: {
  //       synonym: {
  //         doc: 'Returns the synonym of a word',
  //         schema: z.string(),
  //         examples: [
  //           { args: ['small'], returns: 'tiny' },
  //           { args: ['fast'], returns: 'quick' },
  //           { args: ['embeddable'], returns: 'compact' },
  //         ],
  //       },
  //     },
  //   },
  //   { debug: true },
  // );

  // await runScript(
  //   /*js*/ `
  //     topics.map(t => $placeholder('note', t));
  //   `,
  //   {
  //     context: { topics: ['Anush Dsouza', 'Gautam Rangarajan'] },
  //     placeholders: {
  //       note: {
  //         doc: 'Creates a structured note with title, content, tags, and metadata',
  //         schema: z
  //           .object({
  //             title: z.string().min(3).max(100).describe('A concise, descriptive title'),
  //             content: z.string().min(10).max(1000).describe('The main body of the note'),
  //             tags: z
  //               .array(z.string())
  //               .min(1)
  //               .max(5)
  //               .describe('Relevant keywords for categorization'),
  //             priority: z
  //               .enum(['high', 'medium', 'low'])
  //               .describe('The importance level of this note'),
  //             status: z
  //               .enum(['draft', 'review', 'published', 'archived'])
  //               .describe('Current workflow status'),
  //           })
  //           .describe('A structured note object with title, content, tags, and metadata'),
  //         examples: [
  //           {
  //             args: ['Create a note about TypeScript'],
  //             returns: {
  //               title: 'TypeScript Basics',
  //               content:
  //                 'TypeScript is a strongly typed programming language that builds on JavaScript, providing better tooling at any scale.',
  //               tags: ['programming', 'javascript', 'types'],
  //               priority: 'medium',
  //               status: 'published',
  //             },
  //           },
  //         ],
  //       },
  //     },
  //   },
  //   { debug: true },
  // );

  await runScript(
    /*js*/ `
      const haiku = $placeholder('haiku', 'empowerment');

      [haiku.title, ...haiku.lines].join(\`\n\`);
    `,
    {
      placeholders: {
        haiku: {
          doc: 'Generate a haiku about the provided topic',
          schema: z.object({
            title: z.string().describe('The title of the haiku'),
            lines: z.tuple([z.string(), z.string(), z.string()]).describe('The lines of the haiku'),
          }),
          examples: [
            {
              args: ['programming'],
              returns: {
                title: 'Haiku about programming',
                lines: [
                  'Fingers on keyboard',
                  'Logic flows through my mind now',
                  'Bugs appear, then gone',
                ],
              },
            },
          ],
        },
      },
    },
    { debug: true },
  );
}

// Run the examples
main().catch(console.error);

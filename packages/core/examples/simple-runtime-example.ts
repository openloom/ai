/**
 * Example demonstrating the simplified QuickJS runtime
 *
 * This shows how to run code in a QuickJS sandbox with context and promise handling.
 */

import { z } from 'zod/v4';

import { runScript } from '../src/simple-runtime.ts';

async function main(): Promise<void> {
  console.info('Simple QuickJS Runtime Example\n');
  // Example 1: Haiku Generator
  console.info('\n=== Haiku Example ===');
  const haikuResult = await runScript(
    /*js*/ `
    const haiku = $placeholder('haiku', 'empowerment');
    [haiku.title, ...haiku.lines].join('\\n');
  `,
    {
      placeholders: {
        haiku: {
          doc: 'Generate a haiku about the provided topic',
          args: z.string().describe('The topic of the haiku'),
          returns: z.object({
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
                  'Bugs appear, then gone'
                ]
              },
            },
            {
              args: ['nature'],
              returns: {
                title: 'Haiku about nature',
                lines: [
                  'Cherry blossoms bloom',
                  'Softly falling to the ground',
                  'Spring is in the air'
                ]
              },
            },
          ],
        },
      },
    },
    { debug: true },
  );
  console.info(haikuResult);

  // Example 2: Synonym Lookup
  console.info('\n=== Synonym Example ===');
  const synonymResult = await runScript(
    /*js*/ `
    features.map(feature => ({
      word: feature,
      synonym: $placeholder('synonym', feature).result
    }));
  `,
    {
      context: { features: ['small', 'fast', 'embeddable'] },
      placeholders: {
        synonym: {
          doc: 'Returns the synonym of a word',
          args: z.string().describe('The word to find a synonym for'),
          returns: z.object({
            result: z.string()
          }),
          examples: [
            {
              args: ['small'],
              returns: { result: 'tiny' },
            },
            {
              args: ['fast'],
              returns: { result: 'quick' },
            },
            {
              args: ['embeddable'],
              returns: { result: 'compact' },
            },
          ],
        },
      },
    },
    { debug: true },
  );
  console.info(JSON.stringify(synonymResult, null, 2));

}

// Run the examples
main().catch(console.error);

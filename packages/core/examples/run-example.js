// File extensions are required for ESM imports
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Import the runtime from the TypeScript file
// Node.js will strip types with the --experimental-strip-types flag
import { runQuickJsModule } from '../src/runtime.ts';

// Get directory name in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runExample(exampleName) {
  const examplePath = path.join(__dirname, `${exampleName}.js`);

  if (!fs.existsSync(examplePath)) {
    console.error(`Example not found: ${examplePath}`);
    process.exit(1);
  }

  console.log(`Running example: ${exampleName}`);
  console.log('-'.repeat(50));

  try {
    // Read the example file
    const exampleCode = fs.readFileSync(examplePath, 'utf-8');

    // Execute the example in the runtime
    const result = await runQuickJsModule(exampleCode, {
      // Use these options to control the LLM behavior
      temperature: 0.7,
      maxTokens: 2000,
      model: process.env.OPENLOOM_MODEL || 'llama3',
      // Set cache to false for testing to ensure fresh responses
      cacheResponses: false,
    });

    console.log('-'.repeat(50));
    console.log('Example completed successfully!');
    console.log('Result:', result);
  } catch (error) {
    console.error('Error running example:', error);
    process.exit(1);
  }
}

// Get the example name from command line arguments
const exampleName = process.argv[2] || 'hello-world';
runExample(exampleName);

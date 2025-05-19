import { runQuickJsModule } from './runtime.ts';

async function main(): Promise<void> {
  try {
    // Using console.info for informational messages
    console.info('Running QuickJS runtime test...');
    
    const result = await runQuickJsModule(`
      // Simple test with a placeholder
      const answer = await __callPlaceholder('addNumbers', [2, 3]);
      console.log('The answer is:', answer);
      
      // Export the result
      export default { answer };
    `);
    
    console.info('Test completed successfully!');
    console.info('Final result:', result);
  } catch (error) {
    console.error('Test failed:', error);
    process.exit(1);
  }
}

// Using void operator to explicitly ignore the promise
void main();

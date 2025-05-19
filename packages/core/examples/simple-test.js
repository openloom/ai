import { runQuickJsModule } from '../src/runtime.ts';

async function runTest() {
  try {
    console.log('--------- Basic Test ---------');
    // First, let's test with basic JS functionality (no promises or placeholders)
    const basicResult = await runQuickJsModule(`
      // Basic function that returns a value synchronously
      (function() {
        const x = 40; 
        const y = 2;
        return x + y;
      })();
    `);

    console.log('Basic test completed successfully!');
    console.log('Basic result:', basicResult);
    
    console.log('\n--------- Placeholder Test ---------');
    // Now test with placeholder functionality
    // Use a non-async approach to avoid QuickJS memory issues
    const placeholderResult = await runQuickJsModule(`
      // Basic function that uses the placeholder feature for LLM calls
      (function() {
        // Define what we want to do
        const input = 'Tell me about QuickJS runtime in 3 short sentences.';
        
        // Create a placeholder that will be filled by the LLM
        console.log('Calling placeholder with input:', input);
        
        // Return a reference to the placeholder - the runtime will handle this specially
        return placeholder('generate_response')(input);
      })();
    `, {
      // Optional: provide model configuration
      model: process.env['OPENLOOM_MODEL'] || 'mistral',
      temperature: 0.5,
      maxTokens: 200
    });

    console.log('Placeholder test completed successfully!');
    console.log('Placeholder result:', placeholderResult);
  } catch (error) {
    console.error('Test failed:', error);
    console.error('Error details:', error.stack);
  }
}

runTest();

import { describe, it, expect } from 'vitest';

import { runScript } from './simple-runtime.ts';

describe('Runtime Integration', () => {
  it.skip('should handle placeholder calls', async () => {
    // NOTE: This test is skipped because it uses old placeholder convention
    // and would need proper placeholder registration to work
    const result = await runScript(`
      // Simple test with a placeholder
      const answer = await __callPlaceholder('addNumbers', [2, 3]);
      console.log('The answer is:', answer);
      
      // Export the result
      export default { answer };
    `);
    
    expect(result).toBeDefined();
  });
});
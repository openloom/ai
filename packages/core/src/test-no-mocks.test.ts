/**
 * This file demonstrates the "No Mocks Policy" ESLint rules.
 * 
 * It contains examples of patterns that are disallowed by the project's
 * testing principles. Each example has an eslint-disable directive to allow
 * the file to pass linting, but the rules are documented and enforced.
 * 
 * The report-unused-disable-directives setting ensures these directives
 * are truly needed, verifying the rules are working properly.
 */
import { describe, it, expect, vi } from 'vitest';

describe('No Mocks Policy Examples', () => {
  it('RULE: No mock functions (vi.fn)', () => {
    // Example of disallowed mock function pattern
    // eslint-disable-next-line no-mocks/no-mocks
    const mockFn = vi.fn();
    mockFn.mockReturnValue('test');
    
    expect(mockFn()).toBe('test');
    
    /* PREFERRED APPROACH:
    // Use a real implementation with controlled behavior
    const testFn = (input: unknown): string => {
      // Controlled implementation for test
      return 'test';
    };
    
    expect(testFn('any input')).toBe('test');
    */
  });

  it('RULE: No module mocking (vi.mock)', () => {
    // Example of disallowed module mocking pattern
    // eslint-disable-next-line no-mocks/no-mocks
    vi.mock('./some-module', () => ({
      default: () => 'mocked',
    }));
    
    /* PREFERRED APPROACH:
    // Create a test-specific implementation of the dependency
    const testModule = {
      default: (): string => 'test result'
    };
    
    // Pass the test implementation as a dependency
    const result = functionUnderTest(testModule);
    expect(result).toBe('expected result');
    */
  });

  it('RULE: No spying on objects (vi.spyOn)', () => {
    // Example of disallowed spying pattern
    const obj = {
      method: () => 'result',
    };
    
    // eslint-disable-next-line no-mocks/no-mocks
    const spy = vi.spyOn(obj, 'method');
    obj.method();
    
    expect(spy).toHaveBeenCalled();
    
    /* PREFERRED APPROACH:
    // Create a test implementation that tracks calls
    const calls: string[] = [];
    const testObj = {
      method: (): string => {
        calls.push('method called');
        return 'result';
      }
    };
    
    // Call the method
    const result = testObj.method();
    
    // Verify behavior based on observable outcome
    expect(result).toBe('result');
    expect(calls).toContain('method called');
    expect(calls.length).toBe(1);
    */
  });

  it('RULE: No Object.defineProperty in tests', () => {
    // Define object with proper type
    const someObject: { property?: string } = {};
    
    // Example of disallowed Object.defineProperty usage in tests
    // eslint-disable-next-line no-mocks/no-mocks
    Object.defineProperty(someObject, 'property', {
      value: 'test',
      writable: true,
    });
    
    expect(someObject.property).toBe('test');
    
    /* PREFERRED APPROACH:
    // Use a proper test fixture with the desired state
    const testObject = {
      property: 'test'
    };
    
    // Test using the fixture's observable behavior
    expect(testObject.property).toBe('test');
    
    // If testing a function that modifies objects:
    function functionUnderTest(obj: { property?: string }): void {
      obj.property = 'modified';
    }
    
    const fixture = { property: 'initial' };
    functionUnderTest(fixture);
    expect(fixture.property).toBe('modified');
    */
  });
});

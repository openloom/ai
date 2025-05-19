/**
 * Minimal QuickJS runtime for Chain of Code
 *
 * This provides a simple way to execute JavaScript code with placeholder support
 * that can be resolved by LLM calls.
 */
import { getQuickJS } from 'quickjs-emscripten';
import type {
  QuickJSWASMModule,
  QuickJSRuntime,
  QuickJSContext,
  QuickJSHandle,
} from 'quickjs-emscripten';

import { callLLM } from './llm.ts';
import { getPlaceholder } from './placeholder.ts';
import type { QuickJSRuntimeOptions, RunOptions } from './types.ts';

// Default runtime options
const DEFAULT_OPTIONS: Required<QuickJSRuntimeOptions> = {
  model: process.env['OPENLOOM_MODEL'] ?? 'mistral',
  temperature: 0.7,
  maxTokens: 1024,
  cacheResponses: true,
};

// Track all active runtimes for cleanup
const activeRuntimes = new Set<QuickJSRuntime>();
let quickJSModule: QuickJSWASMModule | null = null;

/**
 * Initialize QuickJS module
 */
async function getQuickJSModule(): Promise<QuickJSWASMModule> {
  quickJSModule ??= await getQuickJS();
  return quickJSModule;
}

/**
 * Safely converts a QuickJS handle to a JavaScript value
 */
function safeExtract(vm: QuickJSContext, handle: QuickJSHandle): unknown {
  try {
    return vm.dump(handle);
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error extracting value: ${errorMessage}\n`);
    return null;
  }
}

/**
 * Cleanup function on process exit
 */
process.on('exit', () => {
  if (quickJSModule) {
    quickJSModule = null;
  }

  for (const runtime of activeRuntimes) {
    try {
      runtime.dispose();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      process.stderr.write(`Error disposing runtime on exit: ${errorMessage}\n`);
    }
  }
  activeRuntimes.clear();
});

/**
 * Sets up the JavaScript environment with basic globals
 */
function setupEnvironment(vm: QuickJSContext): void {
  // Create console object with basic logging
  const consoleObj = vm.newObject();

  // Create console.log function
  const logFn = vm.newFunction('log', (...args: QuickJSHandle[]): QuickJSHandle => {
    const extractedArgs = args.map((arg) => safeExtract(vm, arg));
    // eslint-disable-next-line no-console
    console.log(...extractedArgs);
    return vm.undefined;
  });

  // Add console.log to console object
  vm.setProp(consoleObj, 'log', logFn);
  vm.setProp(vm.global, 'console', consoleObj);

  // Free temporary handles
  logFn.dispose();
  consoleObj.dispose();
}

/**
 * Simple promise helper to make callback-based APIs easier to work with
 */
function createPromise<T>(): {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
} {
  // Create placeholder functions that will be replaced with actual implementations
  let resolve: (value: T) => void = (_value: T) => {
    process.stderr.write('Warning: Promise resolved before handlers were attached\n');
  };
  let reject: (error: unknown) => void = (_error: unknown) => {
    process.stderr.write('Warning: Promise rejected before handlers were attached\n');
  };

  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

/**
 * Handle placeholder function for LLM calls
 */
function handlePlaceholderCall(
  vm: QuickJSContext,
  name: string,
  args: unknown[],
  options: RunOptions = {},
): Promise<unknown> {
  // Get placeholder hint if available
  const hint = getPlaceholder(name)?.hint;

  // Create a promise we can resolve/reject later
  const { promise, resolve, reject } = createPromise<unknown>();

  // Debug logging in development
  if (process.env['NODE_ENV'] === 'development') {
    process.stderr.write(`[Placeholder] Calling ${name} with args: ${JSON.stringify(args)}\n`);
  }

  // Call the LLM and handle result asynchronously
  callLLM(name, args, hint, { ...DEFAULT_OPTIONS, ...options })
    .then((result) => {
      try {
        resolve(result);
      } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        process.stderr.write(`Error processing LLM result: ${errorMessage}\n`);
        reject(error);
      }
    })
    .catch((error: unknown) => {
      const errorMessage = error instanceof Error ? error.message : String(error);
      process.stderr.write(`LLM call failed: ${errorMessage}\n`);
      reject(error);
    });

  return promise;
}

/**
 * Executes JavaScript code in a QuickJS VM with placeholder support
 */
export async function runQuickJsModule<T = unknown>(
  code: string,
  options: RunOptions = {},
): Promise<T> {
  // Initialize QuickJS
  const QuickJS = await getQuickJSModule();
  const vm = QuickJS.newContext();
  
  // Don't add to activeRuntimes yet - we'll do that after successfully initializing
  // to avoid clean-up issues if initialization fails
  
  // Create a registry for active handles that need disposal
  const handles: QuickJSHandle[] = [];
  
  // Helper to track handles for disposal
  const trackHandle = (handle: QuickJSHandle): QuickJSHandle => {
    handles.push(handle);
    return handle;
  };
  
  // Helper to safely dispose all tracked handles
  const disposeHandles = (): void => {
    // Dispose in reverse order (last created first)
    for (let i = handles.length - 1; i >= 0; i--) {
      const handle = handles[i];
      if (handle) {
        try {
          handle.dispose();
        } catch (error: unknown) {
          const errorMessage = error instanceof Error ? error.message : String(error);
          process.stderr.write(`Error disposing handle: ${errorMessage}\n`);
        }
      }
    }
    handles.length = 0;
  };

  // Track promises that must complete before the VM can be disposed
  // Using void to make TypeScript happy with promises that don't return a value
  const pendingPromises: Promise<unknown>[] = [];

  try {
    // Set up the environment
    setupEnvironment(vm);

    // Create a specialized placeholder marker function
    // Instead of creating promises in QuickJS, we'll use a marker pattern
    // that we can intercept and handle specially in the main JS env
    const placeholderHandler = vm.newFunction(
      '__createPlaceholder',
      (nameHandle: QuickJSHandle, argsHandle: QuickJSHandle): QuickJSHandle => {
        try {
          // Extract name and arguments
          const name = vm.dump(nameHandle) as string;
          const args = vm.dump(argsHandle) as unknown[];
          
          // Create a marker object that we can recognize
          const markerObj = vm.newObject();
          
          // Create and set properties using properly typed values
          const isPlaceholderVal = vm.unwrapResult(vm.evalCode('true'));
          const nameStrVal = vm.newString(name);
          
          vm.setProp(markerObj, 'isPlaceholder', isPlaceholderVal);
          vm.setProp(markerObj, 'name', nameStrVal);
          
          // Set the args as a JSON string to avoid object reference issues
          const argsJson = JSON.stringify(args);
          vm.setProp(markerObj, 'argsJson', vm.newString(argsJson));
          
          // Return the marker object
          return markerObj;
        } catch (error: unknown) {
          // Handle errors in the placeholder function
          const errorMessage = error instanceof Error ? error.message : String(error);
          const jsError = vm.newError(`Placeholder error: ${errorMessage}`);
          vm.throw(jsError);
          jsError.dispose();
          return vm.undefined;
        }
      },
    );
    
    // Register the placeholder handler in the global scope
    vm.setProp(vm.global, '__createPlaceholder', placeholderHandler);
    placeholderHandler.dispose();
    
    // Define the helper for easy placeholder usage
    vm.evalCode(`
      const placeholder = (name) => {
        return (...args) => __createPlaceholder(name, args);
      };
    `);
    
    // Now that setup is complete, add to activeRuntimes
    activeRuntimes.add(vm.runtime);
    
    // Execute the provided code
    const evalResult = vm.evalCode(code);
    
    if (evalResult.error) {
      const error = vm.dump(evalResult.error) as Error;
      evalResult.error.dispose();
      throw error;
    }
    
    let result: unknown;
    
    // Check if the result is a placeholder marker or a promise
    if (vm.typeof(evalResult.value) === 'object') {
      // First check if it's a placeholder
      const isPlaceholderProp = vm.getProp(evalResult.value, 'isPlaceholder');
      const isPlaceholder = vm.typeof(isPlaceholderProp) !== 'undefined' && 
                           vm.dump(isPlaceholderProp) === true;
      isPlaceholderProp.dispose();
      
      if (isPlaceholder) {
        // It's a placeholder, extract the name and args
        const nameProp = vm.getProp(evalResult.value, 'name');
        const argsJsonProp = vm.getProp(evalResult.value, 'argsJson');
        
        const name = vm.typeof(nameProp) === 'string' ? vm.dump(nameProp) as string : 'default';
        const argsJsonStr = vm.typeof(argsJsonProp) === 'string' ? vm.dump(argsJsonProp) as string : '[]';
        
        // Parse the args
        const args = JSON.parse(argsJsonStr) as unknown[];
        
        // Clean up handles
        nameProp.dispose();
        argsJsonProp.dispose();
        evalResult.value.dispose();
        
        // Call the placeholder handler and return the result
        process.stderr.write(`Processing placeholder: ${name} with args: ${argsJsonStr}\n`);
        result = await handlePlaceholderCall(vm, name, args, options);
      } else {
        // Not a placeholder, check if it's a promise
        const thenProp = vm.getProp(evalResult.value, 'then');
        const isPromise = vm.typeof(thenProp) === 'function';
        thenProp.dispose();
        
        if (isPromise) {
        // For promises, we need to manually resolve them in the QuickJS runtime
        // This helps ensure all promises complete before the VM is disposed
        // Create a duplicate of the handle so we can dispose the original
        const promiseHandle = trackHandle(evalResult.value);            // We need to be careful about when we dispose evalResult.value
            // It will be disposed properly after the promise is resolved
        
        // Create a promise for the resolution but avoid circular references
        const promiseResolveHandlers: { resolve: (value: unknown) => void; reject: (error: Error) => void } = {
          resolve: () => {
            throw new Error('Promise resolver not initialized');
          },
          reject: () => {
            throw new Error('Promise rejector not initialized');
          }
        };
        
        // Create the promise first
        const resolutionPromise = new Promise<unknown>((resolve, reject) => {
          // Store the handlers for later use
          promiseResolveHandlers.resolve = resolve;
          promiseResolveHandlers.reject = reject;
        });
        
        // Register the cleanup function to run after resolution
        const cleanupPromise = resolutionPromise
          .then(() => {
            try {
              promiseHandle.dispose();
            } catch (e: unknown) {
              // Ignore disposal errors, but log them in dev mode
              if (process.env['NODE_ENV'] === 'development') {
                const errorMessage = e instanceof Error ? e.message : String(e);
                process.stderr.write(`Warning: Error disposing promise handle: ${errorMessage}\n`);
              }
            }
            return undefined;
          })
          .catch(() => {
            // Also try to dispose on rejection
            try {
              promiseHandle.dispose();
            } catch {
              // Ignore errors completely
            }
            return undefined;
          });
          
        // Add the cleanup to our pending promises
        pendingPromises.push(cleanupPromise);
        
        // Create resolver and rejector functions
        const resolverFn = vm.newFunction('__resolve', (resultHandle: QuickJSHandle): QuickJSHandle => {
          // Safely extract value - specify unknown type for type safety
          const resultValue: unknown = vm.dump(resultHandle);
          promiseResolveHandlers.resolve(resultValue);
          return vm.undefined;
        });
        
        const rejecterFn = vm.newFunction('__reject', (errorHandle: QuickJSHandle): QuickJSHandle => {
          // Ensure we have a proper Error object - dump can return any type
          const errorValue = vm.dump(errorHandle);
          let errorToReject: Error;
          
          if (errorValue instanceof Error) {
            errorToReject = errorValue;
          } else if (typeof errorValue === 'string') {
            errorToReject = new Error(errorValue);
          } else {
            errorToReject = new Error(String(errorValue));
          }
          
          promiseResolveHandlers.reject(errorToReject);
          return vm.undefined;
        });
        
        // Execute the promise resolution in QuickJS
        try {
          const thenFn = vm.getProp(promiseHandle, 'then');
          const resolverHandle = trackHandle(resolverFn);
          const rejecterHandle = trackHandle(rejecterFn);
          
          // Call promise.then(resolver, rejecter)
          const callResult = vm.callFunction(thenFn, promiseHandle, [resolverHandle, rejecterHandle]);
          
          // Clean up function handles
          callResult.dispose();
          thenFn.dispose();
        } catch (error: unknown) {
          // Dispose the promise handle if setup fails
          try {
            promiseHandle.dispose();
          } catch (e: unknown) {
            // Ignore disposal errors, but log them in dev mode
            if (process.env['NODE_ENV'] === 'development') {
              const errorMessage = e instanceof Error ? e.message : String(e);
              process.stderr.write(`Warning: Error disposing promise handle: ${errorMessage}\n`);
            }
          }
          
          const errorMessage = error instanceof Error ? error.message : String(error);
          promiseResolveHandlers.reject(new Error(`Error setting up promise resolution: ${errorMessage}`));
        }
        
        // Wait for the promise to resolve or reject
        try {
          result = await resolutionPromise;
        } catch (promiseError: unknown) {
          if (promiseError instanceof Error) {
            throw promiseError;
          } else {
            throw new Error(String(promiseError));
          }
        }
      } else {
        // Not a promise, just extract the value
        result = vm.dump(evalResult.value) as T;
        evalResult.value.dispose();
        }
      }
    } else {
      // Regular value, just extract it
      result = vm.dump(evalResult.value) as T;
      evalResult.value.dispose();
    }
    
    // Wait for all pending LLM calls to complete before returning
    await Promise.all(pendingPromises);
    
    return result as T;
  } catch (error: unknown) {
    // Clean up on error
    disposeHandles();
    throw error;
  } finally {
    try {
      // Wait for all pending operations to complete
      if (pendingPromises.length > 0) {
        try {
          await Promise.all(pendingPromises).catch((e: unknown) => {
            // Log but don't throw, as we're in cleanup
            process.stderr.write(`Warning: Error in pending promises during cleanup: ${e}\n`);
          });
        } catch (error: unknown) {
          // Don't throw, just log, as we're cleaning up
          process.stderr.write(`Warning: Error waiting for pending promises: ${error}\n`);
        }
      }
    } finally {
      try {
        // Clean up all tracked handles first
        disposeHandles();
      } catch (error: unknown) {
        // Log but continue with disposal
        process.stderr.write(`Warning: Error disposing handles: ${error}\n`);
      }
      
      try {
        // Remove from active runtimes list before disposal
        activeRuntimes.delete(vm.runtime);
      } catch (error: unknown) {
        // Log but continue with disposal
        process.stderr.write(`Warning: Error removing runtime from registry: ${error}\n`);
      }
      
      try {
        // Final disposal of the context
        vm.dispose();
      } catch (error: unknown) {
        // At this point, we've tried our best - just log the error
        process.stderr.write(`Warning: Error disposing QuickJS context: ${error}\n`);
      }
    }
  }
}

// Re-export types for convenience
export type { QuickJSRuntimeOptions, RunOptions };

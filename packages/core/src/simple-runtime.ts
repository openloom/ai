/**
 * Simple QuickJS Runtime
 *
 * This provides a simplified interface for executing JavaScript code in a QuickJS sandbox
 * with context objects and promise handling.
 */

import {
  newQuickJSAsyncWASMModuleFromVariant,
  Scope,
  type QuickJSHandle,
  type SuccessOrFail,
} from 'quickjs-emscripten';
import variant from '@jitl/quickjs-ng-wasmfile-debug-asyncify';
import type { Hint } from './types.ts';
import { callLLM, type CompleteOptions } from './llm.ts';

const quickjs = await newQuickJSAsyncWASMModuleFromVariant(variant);

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export interface Placeholder<T = unknown> {
  name: string;
  hint: Hint<T>;
}

export interface GlobalOptions {
  context?: Record<string, JsonValue> | undefined;
  placeholders?: Record<string, Hint> | undefined;
}

class Runtime {
  readonly #scope = new Scope();
  readonly #runtime = this.#scope.manage(quickjs.newRuntime());
  readonly #vm = this.#scope.manage(this.#runtime.newContext());
  readonly #options: CompleteOptions;
  readonly #placeholders: Record<string, Placeholder>;
  readonly #dump = this.#vm.dump as (this: void, handle: QuickJSHandle) => unknown;

  constructor(global: GlobalOptions, options: CompleteOptions = {}) {
    this.#options = options;
    this.#placeholders = Object.fromEntries(
      Object.entries(global.placeholders ?? {}).map(([name, hint]) => [name, { name, hint }]),
    ) as Record<string, Placeholder>;

    this.#vm.setProp(this.#vm.global, '$placeholder', this.#createPlaceholderFn());

    if (global.context) {
      for (const [key, value] of Object.entries(global.context)) {
        this.#vm.setProp(this.#vm.global, key, this.#scope.manage(this.#toQuickJs(value)));
      }
    }
  }

  async evalCode(code: string): Promise<unknown> {
    const result = await this.#vm.evalCodeAsync(code);
    return this.#toValue(result);
  }

  dispose() {
    this.#scope.dispose();
  }

  #toValue(handle: SuccessOrFail<QuickJSHandle, QuickJSHandle>): unknown {
    return this.#vm.unwrapResult(handle).consume(this.#dump);
  }

  #consume(handle: QuickJSHandle): unknown {
    return handle.consume(this.#dump);
  }

  #toQuickJs(value: unknown): QuickJSHandle {
    const result = this.#vm.evalCode(`(${JSON.stringify(value)})`);
    return result.unwrapOr(this.#vm.undefined);
  }

  #createPlaceholderFn() {
    return this.#scope.manage(
      this.#vm.newAsyncifiedFunction(
        '$placeholder',
        async (
          nameHandle: QuickJSHandle,
          ...argHandles: QuickJSHandle[]
        ): Promise<QuickJSHandle> => {
          const name = this.#consume(nameHandle) as string;
          const placeholder = this.#placeholders?.[name];
          if (!placeholder) {
            throw new Error(`Placeholder ${name} not found`);
          }
          const args = argHandles.map((argHandle) => this.#consume(argHandle));
          return this.#toQuickJs(await callLLM(name, args, placeholder.hint, this.#options));
        },
      ),
    );
  }
}

export async function runScript<T = unknown>(
  code: string,
  global?: GlobalOptions,
  options: CompleteOptions = {},
): Promise<T> {
  const runtime = new Runtime(global ?? {}, options);
  const result = await runtime.evalCode(code);
  runtime.dispose();
  console.log(result);
  return result as T;

  // const waitFor = vm.newFunction('waitFor', (handle: QuickJSHandle) => {
  //   const promise = vm.newPromise();
  //   promise.resolve(handle);
  //   return promise.handle;
  // });

  // vm.setProp(vm.global, 'waitFor', waitFor);
  // const ctx = vm.newObject();

  // for (const [key, value] of Object.entries(context)) {
  //   vm.setProp(ctx, key, vm.newString(String(value)));
  // }

  // vm.setProp(vm.global, 'context', ctx);

  // const result = vm.evalCode(code);

  // vm.dispose();

  // return result;

  // if (result.error) {
  //   throw result.error;
  // }

  // const resolved = await vm.resolvePromise(result.value);
  // result.value.dispose();
  // const value = vm.unwrapResult(resolved);
  // resolved.dispose();
  // return vm.dump(value);
}

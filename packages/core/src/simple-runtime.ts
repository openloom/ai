/**
 * Simple QuickJS Runtime
 *
 * This provides a simplified interface for executing JavaScript code in a QuickJS sandbox
 * with context objects and promise handling.
 */

import { inspect } from 'util';

import variant from '@jitl/quickjs-ng-wasmfile-debug-asyncify';
import { newQuickJSAsyncWASMModuleFromVariant, Scope } from 'quickjs-emscripten';
import type { QuickJSHandle, SuccessOrFail } from 'quickjs-emscripten';

import { callLLM } from './llm.ts';
import type { CompleteOptions } from './llm.ts';
import type { Hint } from './types.ts';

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
  // eslint-disable-next-line @typescript-eslint/unbound-method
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

  dispose(): void {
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

  #createPlaceholderFn(): QuickJSHandle {
    return this.#scope.manage(
      this.#vm.newAsyncifiedFunction(
        '$placeholder',
        async (
          nameHandle: QuickJSHandle,
          ...argHandles: QuickJSHandle[]
        ): Promise<QuickJSHandle> => {
          const name = this.#consume(nameHandle) as string;
          const placeholder = this.#placeholders[name];
          if (!placeholder) {
            throw new Error(`Placeholder ${name} not found`);
          }
          const args = argHandles.map((argHandle) => this.#consume(argHandle));
          console.debug(
            `Calling placeholder ${name} with args ${inspect(args)} and hint ${inspect(placeholder.hint)}`,
          );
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
  return result as T;
}

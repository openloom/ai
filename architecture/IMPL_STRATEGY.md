## OpenLoom Semantic Placeholder Strategy

### Overview

This document outlines the strategy for semantic placeholders within the OpenLoom runtime. Semantic placeholders clearly define interactions with a Large Language Model (LLM) during runtime, using structured metadata to guide the LLM, enhancing accuracy and consistency.

---

## 1 · Placeholder API Definition

```ts
// src/placeholder.ts
import { z, ZodTypeAny } from 'zod';

/** Metadata guidance for LLM invocation */
export interface Hint<T = unknown> {
  /** Concise description of placeholder functionality */
  doc?: string;
  /** Schema to validate the LLM response */
  schema?: ZodTypeAny;
  /** Few-shot examples to guide the LLM explicitly */
  examples?: Array<{ args: unknown[]; returns: T }>;
}

export type Placeholder<T> = (...args: any[]) => Promise<T>;

export interface Registered<T = unknown> {
  name: string;
  hint: Hint<T>;
}

const registry = new Map<string, Hint<any>>();

export function placeholder<T>(name: string, hint: Hint<T> = {}): Placeholder<T> {
  registry.set(name, hint);
  return (...args: any[]) => (globalThis as any)[name](...args) as unknown as Promise<T>;
}

export function listPlaceholders(): Registered[] {
  return Array.from(registry, ([name, hint]) => ({ name, hint }));
}
```

---

## 2 · LMulator Interaction with Metadata

```ts
// src/lmulator.ts
import { complete } from './model.js';
import { Hint } from './placeholder.js';

export async function lmulate(name: string, args: unknown[], hint: Hint): Promise<unknown> {
  const lines = [
    `You are simulating a JavaScript function named **${name}**.`,
    hint.doc ? `Description: ${hint.doc}` : '',
    hint.schema ? `Must satisfy JSON schema (TypeScript style): ${hint.schema.toString()}` : '',
    args.length ? `Arguments provided (JSON): ${JSON.stringify(args)}` : '',
  ];

  if (hint.examples?.length) {
    lines.push('Examples:');
    for (const ex of hint.examples) {
      lines.push(
        `  • ${name}(${JSON.stringify(ex.args).slice(1, -1)}) → ${JSON.stringify(ex.returns)}`,
      );
    }
  }

  lines.push('Return ONLY valid JSON. No prose.');

  const json = await complete(lines.filter(Boolean).join('\n'));
  return JSON.parse(json);
}
```

---

## 3 · QuickJS Integration Strategy

```ts
// src/runQuickJsModule.ts snippet
import { listPlaceholders } from './placeholder.js';

const declared = listPlaceholders();

for (const { name } of declared) {
  ctx.evalCode(`
    globalThis.${name} = (...a) =>
      __callPlaceholder("${name}", JSON.stringify(a));
  `);
}

const cache = new Map<string, Promise<unknown>>();

function hostPlaceholderBridge(nameStr: string, argJson: string): JSValueConst {
  const name = String(nameStr);
  const args = JSON.parse(argJson);
  const hint = declared.find((d) => d.name === name)?.hint ?? {};

  if (!cache.has(name)) {
    cache.set(name, lmulate(name, args, hint));
  }
  const promise = cache.get(name)!;
  return ctx.newPromise((res, rej) =>
    promise.then(
      (v) => res(ctx.toHandle(v)),
      (e) => rej(ctx.toHandle(e)),
    ),
  );
}

ctx.setProp(
  ctx.global,
  '__callPlaceholder',
  ctx.newFunction('.__callPlaceholder', hostPlaceholderBridge),
);
```

---

## 4 · Example Implementation

```ts
// example/placeholders.ts
import { placeholder } from '@openloom/core';
import { z } from 'zod';

export const sentimentScore = placeholder<number>('sentimentScore', {
  doc: 'Evaluate sentiment as a numeric score from −1 (negative) to 1 (positive).',
  schema: z.number().gte(-1).lte(1),
  examples: [
    { args: ['I love coding!'], returns: 0.9 },
    { args: ['This is terrible.'], returns: -0.8 },
  ],
});
```

Usage:

```ts
const result = await sentimentScore('Great job!');
```

---

## 5 · Practical Example

```bash
pnpm openloom dev
[lmulate] sentimentScore → 0.82
→ 👍
```

Metadata-driven placeholders ensure precise and predictable interactions with the LLM from the first use.

---

### Summary

- Clear API for semantic placeholders leveraging structured metadata
- Precise LMulator interactions guided by documented intent
- Seamless integration with QuickJS for efficient runtime behavior

This strategy enables robust and maintainable integration of LLM capabilities into JavaScript/TypeScript applications with OpenLoom.

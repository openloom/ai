# OpenLoom  ·  Chain-of-Code Runtime (AI-SDK-powered, Code-Gen-Ready)

> **Stable design charter for Windsurf**
> Public surfaces marked **stable** below must remain intact until we bump the major version.
> Tactical PRs may refactor internals, but must not break these guarantees.

---

## 1 · Purpose

Bring the **Chain-of-Code** model ([https://chain-of-code.github.io/](https://chain-of-code.github.io/)) to JavaScript/TypeScript:

| Principle                    | In OpenLoom                                                                                                                                         |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Code ↔ LLM interleaving** | _Semantic placeholders_ are explicit call-sites where deterministic code pauses, an LLM supplies a value, and execution resumes—one pass, no mocks. |
| **Local-first**              | Runs offline in a QuickJS sandbox with a local model (Ollama / LM Studio / Baseten).                                                                |
| **AI-SDK inside**            | All model calls flow through **Vercel AI SDK** adapters; provider swap = env var.                                                                   |
| **Deploy unchanged**         | Placeholder call-sites never change; only the resolver chain does.                                                                                  |
| **Code-gen target**          | API stays minimal so a future Planner can emit source that calls registered placeholders without extra glue.                                        |

---

## 2 · Two North Stars

| Horizon                        | Success snapshot                                                                                                                                                                                |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Near-term** (current sprint) | Developer writes:<br>`const price = await placeholder<number>("fairPrice",{doc:"USD cents"} )("iPhone 15");`<br>Runs `pnpm openloom dev` → receives a plausible number (offline, one LLM call). |
| **Ultimate**                   | A Planner auto-generates TypeScript that calls existing placeholders; OpenLoom executes it locally and in prod with no edits.                                                                   |

All tactical work should keep the **near-term north star** green while paving the way for the ultimate goal.

---

## 3 · Workspace Layout

```
/
├─ packages/
│  ├─ core     # runtime: placeholder API, QuickJS runner, LMulator
│  ├─ demo     # example using placeholders
│  └─ tests    # unit / integration tests
└─ pnpm-workspace.yaml
```

---

## 4 · Stable Public APIs 🎯 code-gen-friendly

### 4.1 `placeholder` **stable**

```ts
import { placeholder } from '@openloom/core';
import { z } from 'zod';

export const sentimentScore = placeholder<number>('sentimentScore', {
  doc: 'Return sentiment from −1 to 1.',
  schema: z.number().gte(-1).lte(1),
  examples: [
    { args: ['I love pizza'], returns: 0.8 },
    { args: ['Terrible'], returns: -0.9 },
  ],
});
```

```ts
function placeholder<T>(
  name: string,
  hint?: {
    doc?: string;
    schema?: z.ZodTypeAny;
    examples?: { args: unknown[]; returns: T }[];
  },
): (...args: any[]) => Promise<T>;
```

### 4.2 Runtime helpers **stable**

| Helper                                 | Responsibility                                                       |
| -------------------------------------- | -------------------------------------------------------------------- |
| `listPlaceholders()`                   | Metadata for VM bootstrap / code-gen.                                |
| `runQuickJsModule({ entry, sources })` | Executes ES2023 ESM once in QuickJS; placeholders already injected.  |
| `lmulate(name, args, hint)`            | Build prompt from `hint`, call model via AI SDK, parse & cache JSON. |

---

## 5 · Execution Flow (one pass)

```mermaid
sequenceDiagram
  participant Host (Node)
  participant VM (QuickJS)
  Host->>VM: inject placeholder globals
  VM->>VM: user code executes
  VM--)Host: __callPlaceholder(name,args)
  Host->>Host: lmulate via AI-SDK • cache
  Host--)VM: Promise → value
  VM->>VM: continue
  VM-->>Host: final result
```

---

## 6 · Local Developer Loop (near-term star)

```bash
brew install ollama && ollama run mistral   # or LM Studio, Baseten

pnpm i
pnpm --filter demo start
# -> “[lmulate] sentimentScore → 0.77”
# -> “👍”
```

Switch provider later:

```bash
export OPENLOOM_LM_ADAPTER=openai
export OPENAI_API_KEY=…
```

_No other changes._

---

## 7 · Guardrails for Tactical Work

1. **Preserve** APIs in §4.
2. Target **ES2023** (native ESM) throughout.
3. Execute user code **only** in QuickJS (never Node `vm`).
4. Model calls flow **only** through Vercel AI SDK adapters.
5. Offline path with Ollama + Mistral **must not break**.
6. All changes must keep the **near-term north star** working end-to-end.

---

### 🌟 Remember

_Today_: a developer manually writes code with placeholders and sees it run offline.
_Tomorrow_: a Planner can generate that code automatically—and OpenLoom will already be the perfect runtime to execute it.

Hold this design steady while shipping tactical improvements.

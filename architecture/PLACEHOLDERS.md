## Semantic Placeholders — Concept Overview for Windsurf

### 📌 What Are Semantic Placeholders?

Semantic placeholders are special call-sites in JavaScript/TypeScript code explicitly designed to delegate tasks or decisions to an LLM (Large Language Model) at runtime. Instead of providing immediate deterministic logic, these placeholders temporarily "pause" execution, ask an LLM for input, and then seamlessly resume execution.

### 🎯 Why Semantic?

They are termed "semantic" because each placeholder explicitly conveys its purpose, context, and expected outcome to the LLM via structured metadata (documentation, schemas, examples). This rich metadata ensures that the LLM can accurately and consistently fulfill the developer's intent, enabling transparent, maintainable, and predictable integrations.

### 🚦 Execution Flow

1. **Encounter Placeholder**: Code execution hits a placeholder (e.g., `await sentimentScore(text)`)
2. **Delegate to LLM**: Placeholder passes context and metadata (doc, schema, examples) to the LLM
3. **Generate Response**: LLM provides a value based on metadata guidance
4. **Resume Execution**: Placeholder seamlessly resumes with the LLM-generated result

### 📚 Example

```ts
import { placeholder } from '@openloom/core';
import { z } from 'zod';

const sentimentScore = placeholder<number>('sentimentScore', {
  doc: 'Determines sentiment polarity from -1 (negative) to 1 (positive).',
  schema: z.number().gte(-1).lte(1),
  examples: [
    { args: ['I love coding!'], returns: 0.9 },
    { args: ['This is terrible'], returns: -0.8 },
  ],
});

const result = await sentimentScore('Great work!');
// result ≈ 0.85, execution continues seamlessly
```

### 🌟 Key Benefits

- **Transparent integration**: Clear, structured intent communicated to the LLM
- **Flexibility & maintainability**: Easy to adjust logic by updating metadata, not call sites
- **Seamless local-to-prod transitions**: No code refactoring needed; placeholders adapt seamlessly across environments
- **Future-proof architecture**: Ideal targets for automated code generation (Chain-of-Code planners)

Semantic placeholders empower developers to easily integrate sophisticated LLM-driven reasoning into their applications, without deep AI expertise or substantial changes to their existing codebase.

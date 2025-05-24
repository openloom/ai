---
trigger: always_on
---

# Implementation Principles

This project follows the implementation principles in this file.

## Prompt Engineering First

When working with LLMs, the project prioritizes prompt engineering to get the correct response formats rather than adding special code handling for different model outputs. This keeps the codebase cleaner and more maintainable. The focus should be on creating system prompts and user prompts that effectively guide the LLM to produce the expected output format directly.

## File Extensions in Imports

Always include file extensions (`.ts`) in relative imports. This is critical because the project uses Node.js's experimental `--experimental-strip-types` flag to run TypeScript files directly, which requires full paths with extensions.

### Two Common Issues

1. **Missing Extensions**: Imports without file extensions will fail at runtime.

   ```typescript
   // ❌ Incorrect: Missing extension
   import { someFunction } from './utils';
   ```

2. **JS Extensions for TS Files**: Using `.js` extensions for TypeScript files is incompatible with the `--experimental-strip-types` execution mode.

   ```typescript
   // ❌ Incorrect: Using .js extension for TypeScript files
   import { someFunction } from './utils.js';
   ```

### Correct Approach

Always use the `.ts` extension for TypeScript files in imports:

```typescript
// ✅ Correct: Extension included
import { someFunction } from './utils.ts';
```

### ESLint Enforcement

The project includes a custom ESLint rule that checks for both issues:

1. Detecting imports without extensions and suggesting `.ts` when appropriate
2. Identifying imports with `.js` extensions that should be `.ts`

The rule intelligently verifies that the TypeScript file exists before suggesting fixes, ensuring accuracy in its recommendations.

### Rationale

This requirement ensures:

- Runtime stability when executing TypeScript directly with `--experimental-strip-types`
- Consistent import patterns across the codebase
- Clear dependency paths that accurately reflect the actual file structure
- Prevention of common errors when transitioning between build environments

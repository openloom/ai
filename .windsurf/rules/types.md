---
trigger: always_on
---

# TypeScript Standards

## Strong Typing

```typescript
// Prefer explicit interfaces
interface ApiParameter {
  name: string;
  in: 'path' | 'query' | 'header' | 'body';
  required: boolean;
  schema?: Schema;
}

// Use discriminated unions for type safety
type Parameter =
  | { type: 'path'; name: string; value: string }
  | { type: 'query'; name: string; value: string | string[] }
  | { type: 'body'; content: unknown };
```

## Strict Linting Rules

Core package enforces strict TypeScript and ESLint rules:

```typescript
// ❌ Errors: No 'any' types, missing return types, unsafe equality
function processData(data: any) {
  return data == null ? null : data;
}

// ✅ Correct: Specific types, explicit returns, strict equality
function processData(data: ApiParameter): ApiParameter | null {
  return data === null ? null : data;
}

// ❌ Error: Type assertion without explanation
const value = data as any;

// ✅ Correct: Use ts-expect-error with explanation when needed
// @ts-expect-error data from external API needs type refinement
const value = data;
```

**Enforced rules:**
- No `any` type usage (error in core, warning in demo)
- Explicit function return types required
- Consistent type imports using `import type`
- Prefer nullish coalescing (`??`) and optional chaining (`?.`)
- No unnecessary conditions or type assertions
- Comment descriptions required for `ts-expect-error` pragmas

## Factory Functions

Create objects with specific behaviors:

```typescript
function createOp(method: string, parameters: Record<string, string>) {
  return {
    build: (): Request => {
      // Return built operation
    },
  };
}
```

## Immutability

Prefer immutable data and pure functions:

```typescript
// ✅ Good: Creates new object
function updateConfig(config: Config, updates: Partial<Config>): Config {
  return { ...config, ...updates };
}

// ❌ Avoid: Mutating arguments
function updateConfig(config: Config, updates: Partial<Config>): void {
  Object.assign(config, updates); // Mutation!
}
```

## No Directive Suppression

**NEVER use lint/type suppression directives unless explicitly instructed:**

```typescript
// ❌ NEVER: Suppressing rules
// eslint-disable-next-line no-unused-vars
const unusedVariable = 'something';

// ❌ NEVER: Suppressing TypeScript errors without explicit instruction
// @ts-expect-error this is convenient but dangerous
const result = someFunction(invalidArgument);

// ✅ Correct: Fix the underlying issue
const usedVariable = 'something';
console.log(usedVariable);
const result = someFunction(validArgument);
```

**Strict adherence:**
- No `eslint-disable` directives without explicit instruction
- No `@ts-expect-error` or `@ts-ignore` without explicit instruction
- When directed to use these, include detailed comment explaining why
- Propose alternative solutions that maintain type safety

## Style Preferences

### Private Members
- Use native `#` syntax: `#privateField` instead of `private privateField`
- Don't add `@private` JSDoc on `#` members (redundant)
- Prefer `readonly` fields when appropriate: `readonly #field`

### Type Declarations
- Use `interface` for object types
- Use `Record<K, V>` for dictionary-like structures
- Use `type` for unions, intersections, primitive aliases

### JSDoc Style
- Document public methods and properties
- Include parameter/return descriptions
- Add examples for complex methods
- Skip redundant information evident from TypeScript types
- Focus on "why" and behavior, not implementation details
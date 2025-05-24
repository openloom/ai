---
trigger: always_on
---

# Testing Standards

## Test Structure

Use Arrange-Act-Assert pattern:

```typescript
it('descriptive test name', async () => {
  // Arrange: setup
  const input = { /* ... */ };
  
  // Act: perform action
  const result = someFunction(input);
  
  // Assert: verify outcome
  expect(result).toMatchObject({ /* expected */ });
});
```

## Test Abstractions

Use high-level abstractions over granular assertions:

```typescript
// ❌ Avoid: Many granular assertions
it('handles path parameters', async () => {
  const result = buildRequest(params);
  expect(result.url).toBe('/test/42');
  expect(result.method).toBe('GET');
  expect(result.headers.get('content-type')).toBe('application/json');
  // Many more assertions...
});

// ✅ Better: Custom matchers and factories
it('handles path parameters', async () => {
  const { build } = createOp('get', { id: 'path' });
  const request = build({ id: '42' });
  await expect(request).toMatchRequest({
    url: '/test/42',
    method: 'GET',
  });
});
```

Key abstractions:
- **Factory Functions**: createOp() for test environments
- **Custom Matchers**: toMatchRequest() for multi-property verification
- **Test Data Builders**: Use schema definitions for consistent test data
- **Focused Scope**: One behavior per test

## Output Verification

### Prefer Full Output Testing

For text generation functions, use complete output verification:

```typescript
// ❌ Avoid: Fragmented contains checks
it('generates prompt', () => {
  const result = generatePrompt(schema);
  expect(result).toContain('Properties');
  expect(result).toContain('* **testProp**: string');
  expect(result).toContain('[min: 5]');
});

// ✅ Better: Full output verification
it('generates prompt', () => {
  const result = generatePrompt(schema);
  expectOutput(result).toEqual(`
### Properties

- **testProp**: string (A test property) [min: 5]
- **count**: number (Item count) [min: 1]
  `);
});
```

Benefits:
- Complete verification vs fragments
- Better error messages with exact diffs
- Living documentation of function behavior
- Catches subtle formatting regressions

Use full output testing utilities:

```typescript
import { expectOutput } from './test-utils.ts';
expectOutput(actualResult).toEqual(expectedOutput);
```

**When to use each:**
- **Full output**: Text generation, templates, formatters, exact formatting matters
- **Fragmented**: Very large outputs, dynamic content, integration tests

## No Implementation Access

Never use Object.defineProperty in tests:

```typescript
// ❌ Avoid: Modifying private implementation
Object.defineProperty(someObject, 'privateMember', {
  value: mockImplementation,
  configurable: true,
});

// ✅ Better: Test fixtures in known state
const fixture = createTestFixture({
  withBehavior: 'expected behavior',
});
const result = fixture.performAction();
expect(result).toBe('expected result');
```

## No Mocks Policy

Use real implementations with controlled inputs:

```typescript
// ❌ Avoid: Mocks and spies
const mockService = { process: jest.fn().mockReturnValue('processed') };

// ✅ Better: Factory functions with real implementations
const { service, calls } = createTestService();
const result = handler.handleData('input');
expect(result).toBe('processed');
expect(calls).toEqual([{ method: 'process', args: ['input'] }]);
```

**Why avoid mocks:**
- Brittle tests coupled to implementation
- False positives when real implementation fails
- Poor refactoring support
- Obscured intent

**Alternatives:**
- Factory functions with instrumentation
- In-memory services for databases/APIs
- Dependency injection only when code uses interfaces
- Realistic implementations over test-specific versions

## Code Quality

Tests must follow same standards as production code:

- **Strict Types**: No `any` or generic `Function` types
- **Lint Compliance**: No disabled rules without justification
- **Proper Typing**: All fixtures and implementations typed correctly
- **No Type Assertions**: Avoid casting, use proper types

## Coverage

Uses Istanbul for coverage reporting:
- Reports in `coverage` directory (excluded from git)
- Uploaded to Codecov in CI
- Aim for high coverage on core functionality
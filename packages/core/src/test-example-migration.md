# Test Migration Example

This shows how to migrate from fragmented `contains` checks to full output testing.

## Before (Fragmented Testing)
```typescript
it('should render complex output', () => {
  const result = generateSomeOutput();
  
  expect(result).toContain('Expected section');
  expect(result).toContain('Some property');
  expect(result).toContain('Another detail');
  // ... many more contains checks
});
```

**Problems:**
- Doesn't verify the full output structure
- Easy to miss formatting issues
- Hard to understand what the complete output should be
- Brittle when output format changes

## After (Full Output Testing)
```typescript
it('should render complex output', () => {
  const result = generateSomeOutput();
  
  expectOutput(result).toEqual(`Expected section

Some property: value (description) [constraint]
Another detail: more info

Complete structure with proper formatting`);
});
```

**Benefits:**
- Tests the complete output structure
- Shows exactly what the output should be
- Easy to update when format changes (just copy actual output)
- Clear failure messages with line-by-line diffs

## Migration Strategy

1. **Run the test** to see what the actual output is
2. **Copy the actual output** to the test expectation
3. **Verify it's correct** according to specs
4. **Use test utilities** like `expectOutput()` for better error messages

## Example with Template Support
```typescript
it('should render dynamic content', () => {
  const result = generateOutput(userId: '123', name: 'Alice');
  
  expectOutput(result).toMatchTemplate(`
User Profile

- **id**: {{userId}}
- **name**: {{name}} (Full name)
- **status**: active
`, { userId: '123', name: 'Alice' });
});
```

This approach makes tests more maintainable and gives better confidence in the output format.
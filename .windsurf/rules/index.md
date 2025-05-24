---
trigger: always_on
---

# Chain of Code (CoC) AI Assistant Guide

## Project Overview

Chain of Code (CoC) project - TypeScript monorepo implementing the Chain of Code pattern that bridges natural language understanding with secure code execution using QuickJS sandboxing.

## AI Workflow

1. **Understand First**
   - Explore existing patterns before suggesting changes
   - Study test files to understand behavior and edge cases
   - Recognize intent behind code organization

2. **Iterative Exploration**
   - Start broad (architecture) → narrow (specific components)
   - Articulate understanding before making recommendations

3. **Respect Established Patterns**
   - Match existing style, naming, and architectural decisions
   - Use same patterns for error handling, types, testing
   - Diverge only when explicitly requested

4. **Collaboration Mode**
   - Provide reasoning behind suggestions
   - Ask clarifying questions vs making assumptions
   - Present options with pros/cons for multiple approaches

5. **Contextual Awareness**
   - Consider broader codebase impact
   - Pay attention to performance, maintainability, compatibility
   - Follow TypeScript best practices and type safety

## Key Constraints

- **Security**: All code execution must use QuickJS sandbox - never native eval/Function
- **Dependencies**: Use only existing packages (Zod v4, QuickJS) - request permission for new ones
- **Imports**: Always include `.ts` extensions in relative imports
- **Testing**: Prefer full output testing over fragmented contains checks
- **No Mocks**: Use real implementations with controlled inputs
- **Type Safety**: Strict TypeScript, no `any` types, explicit return types

## Project Structure

```
packages/
├── core/           # Core CoC functionality
└── demo/           # Implementation examples
```

## Important Files

- `packages/core/src/`: Core implementation
- `test-utils.ts`: Full output testing utilities
- `*.test.ts`: Tests co-located with implementation
- `tsconfig.json`: Strict TypeScript configuration
- `vitest.config.ts`: Test configuration with Istanbul coverage

## Communication Guidelines

- **Scope**: Focus on defined task, request permission to expand
- **Dependencies**: Use existing packages only
- **Clarity**: Bullet points, diff format for changes
- **Testing**: Specify which tests to modify/add
- **Security**: Highlight potential security issues

## Required Approvals

Get explicit approval before:
- Adding new dependencies
- Expanding task scope  
- Making architectural changes
- Using directive-based lint/type suppression

## File-Specific Rules

Read these for detailed guidance:
- `chain-of-code.md`: CoC pattern implementation
- `testing-basics.md`: Testing standards and full output verification
- `types.md`: TypeScript patterns and strict linting
- `implementation.md`: Import rules and prompt engineering
- `libraries.md`: Required library constraints
- `interaction.md`: Detailed interaction guidelines
---
trigger: always_on
---

# Windsurf Rules Summary

This document summarizes the development approach and philosophy communicated by the Windsurf rules for AI assistants working on this Chain of Code project.

## Core Philosophy: Security-First, Quality-Obsessed TypeScript Development

### AI Collaboration Paradigm
- **Understanding Before Action**: Explore existing patterns, study tests, recognize intent before suggesting changes
- **Iterative and Respectful**: Start broad → narrow focus, respect established patterns, only diverge when explicitly requested
- **Transparent Communication**: Provide reasoning, ask clarifying questions, present options with pros/cons
- **Explicit Permission Culture**: Get approval for dependencies, scope expansion, architectural changes

### Technical Standards: Uncompromising Quality

**Type Safety Obsession**
- Strict TypeScript with no `any` types permitted
- Explicit return types required for all functions
- Never use lint/type suppression directives unless explicitly instructed
- Prefer immutable data structures and pure functions
- Use discriminated unions, explicit interfaces, factory functions

**Testing Philosophy: Real Over Mock**
- **No Mocks Policy**: Use real implementations with controlled inputs vs mocks/spies
- **Full Output Testing**: Complete verification for text generation rather than fragmented contains checks
- **High-Level Abstractions**: Custom matchers and factory functions over granular assertions
- **Same Quality Standards**: Tests must follow same strict typing and linting as production code

### Security-First Architecture

**Sandboxed Execution**
- **Non-negotiable**: All dynamic code execution must use QuickJS sandbox
- Never use native JavaScript `eval()` or `Function` constructor
- Implement strict resource limits, timeouts, comprehensive error handling
- This security requirement cannot be compromised

**Dependency Constraints**
- **Locked Ecosystem**: Only use existing packages (Zod v4, QuickJS)
- Explicit permission required for any new dependencies
- Use first-party `z.toJSONSchema` - no third-party Zod conversion libraries

### Chain of Code Implementation Pattern

**Core Workflow**
1. **Code as Universal Interface**: Bridge natural language → executable code → results
2. **Progressive Refinement**: Start simple, iteratively improve based on execution feedback
3. **LM Integration**: Use language models for undefined behaviors, explanations, improvements

**Quality Gates**
- All generated code must be properly typed
- Follow project conventions and patterns
- Include appropriate error handling and documentation
- Add tests for critical execution paths

### Technical Infrastructure Requirements

**Import System**
- **Critical**: Always include `.ts` extensions in relative imports
- Required for Node.js `--experimental-strip-types` direct execution
- Custom ESLint rules enforce this pattern

**Development Approach**
- **Prompt Engineering First**: Solve LLM output issues through better prompts, not special code handling
- **Monorepo Structure**: Core functionality in `packages/core/`, examples in `packages/demo/`
- **Co-located Testing**: Tests alongside implementation with Istanbul coverage

### Communication Protocol

**Interaction Style**
- Prioritize clarity and brevity
- Use bullet points, diff format for changes
- Break complex changes into logical steps
- Highlight security issues, request permission for security changes

**Approval Gates**
AI must get explicit approval before:
- Adding dependencies or expanding scope
- Making architectural changes
- Using directive-based suppression
- Implementing alternative approaches

## Overall Approach

The rules establish a development culture that prioritizes **security through sandboxing**, **quality through strict typing and testing**, and **collaboration through explicit communication and permission protocols**. The AI assistant is positioned as a thoughtful collaborator that understands existing patterns, respects architectural decisions, and maintains the highest standards for type safety and code quality while implementing the innovative Chain of Code pattern safely.

## Quick Reference

- Start with `index.md` for the main AI assistant guide
- See `chain-of-code.md` for CoC pattern implementation details
- Review `testing-basics.md` for full output testing approach
- Check `types.md` for strict TypeScript standards
- Read `libraries.md` for dependency constraints
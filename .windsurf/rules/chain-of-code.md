---
trigger: manual
---

# Chain of Code (CoC) Implementation

## Core Principles

1. **Code as Universal Interface**
   - Code bridges natural language and execution
   - Generate executable code from natural language queries
   - Use LLM for undefined behaviors and edge cases

2. **Progressive Refinement**
   - Start with simple code generation
   - Iteratively refine based on execution feedback
   - Combine deterministic execution with LM assistance

3. **Safe Execution**
   - Execute code in secure QuickJS sandbox only
   - Implement strict resource limits and timeouts
   - Provide clear error handling and fallbacks

## Implementation Guidelines

### Code Generation
- Generate TypeScript/JavaScript following project conventions
- Include type annotations for type safety
- Add comments explaining complex logic
- Prefer functional programming patterns

### Error Handling
- Implement comprehensive error boundaries
- Provide meaningful error messages with context
- Include fallback mechanisms when execution fails
- Log errors with sufficient debugging context

### LM Integration
Use LM for:
- Handling undefined behaviors
- Providing natural language explanations
- Suggesting code improvements
- Generating test cases

### Performance
- Optimize for both cold and warm starts
- Implement caching where appropriate
- Monitor and log performance metrics
- Set reasonable timeouts and resource limits

## CoC Workflow

1. **Code Generation**
   - Parse user intent from natural language
   - Generate initial executable code
   - Validate syntax and structure

2. **Execution**
   - Run in QuickJS sandboxed environment
   - Capture execution results and outputs
   - Handle errors gracefully with fallbacks

3. **Refinement**
   - Analyze execution results
   - Refine code if needed based on feedback
   - Provide explanations for changes

## Quality Standards

- All generated code must be properly typed
- Include appropriate error handling
- Follow project code style and conventions
- Include relevant comments and documentation
- Add unit tests for critical execution paths
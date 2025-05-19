---
trigger: manual
---

# Chain of Code (CoC) Implementation Rules

## 📚 Research Background

Chain of Code (CoC) is an innovative approach that bridges natural language understanding with code execution. This rule defines how to implement and work with the Chain of Code pattern in the OpenLoom AI project.

## 🧠 Core Principles

1. **Code as Universal Interface**

   - Treat code as the primary interface between natural language and execution
   - Generate executable code from natural language queries
   - Use language models to handle undefined behaviors and edge cases

2. **Progressive Refinement**

   - Start with simple code generation
   - Iteratively refine based on execution feedback
   - Combine deterministic execution with LM assistance

3. **Safe Execution**
   - Execute code in a secure sandbox
   - Implement strict resource limits
   - Provide clear error handling and fallbacks

## 🛠 Implementation Guidelines

### Code Generation

- Generate TypeScript/JavaScript code that follows project conventions
- Include type annotations for better type safety
- Add comments explaining complex logic
- Prefer functional programming patterns

### Error Handling

- Implement comprehensive error boundaries
- Provide meaningful error messages
- Include fallback mechanisms when code execution fails
- Log errors with sufficient context

### LM Integration

- Use the LM for:
  - Handling undefined behaviors
  - Providing natural language explanations
  - Suggesting code improvements
  - Generating test cases

### Performance

- Optimize for both cold and warm starts
- Implement caching where appropriate
- Monitor and log performance metrics
- Set reasonable timeouts and resource limits

## 🔄 Workflow Integration

1. **Code Generation**

   - Parse user intent
   - Generate initial code
   - Validate syntax and structure

2. **Execution**

   - Run in sandboxed environment
   - Capture execution results
   - Handle errors gracefully

3. **Refinement**
   - Analyze execution results
   - Refine code if needed
   - Provide explanations for changes

## ✅ Quality Standards

- All generated code must be properly typed
- Include appropriate error handling
- Follow project code style
- Include relevant comments and documentation
- Add unit tests for critical paths

## 📚 References

- [Chain of Code Research Paper](https://chain-of-code.github.io/paper.pdf)
- [Heroku Inference API Docs](https://devcenter.heroku.com/articles/heroku-inference)
- [QuickJS Documentation](https://github.com/justjake/quickjs-emscripten)

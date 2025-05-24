---
trigger: always_on
---

This project uses the libraries and approaches documented here. Do not switch libraries or approaches without a change to this file.

## Zod

This library uses `zod/v4` as the API for describing schemas.

It uses the first-party `z.toJSONSchema` to convert Zod schemas to JSON schema. Do not create new utilities for converting Zod to JSON Schema, and do not add any new libraries to support converting Zod to JSON Schema.

- Do _not_ use `zod-to-json-schema`
- Zod v4 is exposed as a `zod/v4` entry point in 3.x versions of Zod.

## Sandboxing

The project requires using QuickJS to evaluate code in a sandbox. Code cannot be run in the current JS environment for security reasons.

Key points:

1. QuickJS must be used to execute dynamic code
2. Using native JavaScript Function constructor or eval() is not acceptable
3. The sandboxing provided by QuickJS is a critical security requirement
4. All code execution must happen within the QuickJS VM environment

This is a non-negotiable security requirement for the project.

---
trigger: always_on
---

# Project Structure

## Monorepo Layout

```
packages/
├── core/           # Core CoC functionality
│   ├── src/
│   │   ├── *.ts           # Implementation files
│   │   ├── *.test.ts      # Co-located tests
│   │   └── test-utils.ts  # Testing utilities
│   ├── package.json
│   └── tsconfig.json
└── demo/           # Demo implementation
```

## Configuration Files

### Root
- `package.json`: Workspace config, shared dev dependencies, root scripts
- `tsconfig.json`: Base TypeScript configuration
- `vitest.config.ts`: Test configuration with Istanbul coverage
- `pnpm-workspace.yaml`: Workspace definition

### Package-Specific
- `package.json`: Package dependencies and scripts
- `tsconfig.json`: Extends root configuration

## Import Conventions

```typescript
// ✅ Relative imports within package (include .ts extension)
import { thing } from '../util.ts';

// ✅ Package imports between packages
import { thing } from '@openloom/ai';

// Import order: built-ins → external → internal
```

## TypeScript Execution

Project uses Node.js `--experimental-strip-types` for direct TypeScript execution:

```bash
"dev": "node --experimental-strip-types packages/core/src/main.ts"
```

**Key implications:**
- TypeScript files run directly without compilation
- Type annotations stripped at runtime by Node.js
- No build artifacts needed for development
- **Must include `.ts` extensions in import paths**
- Type checking done separately (IDE or `tsc --noEmit`)
- Faster iteration with reduced build overhead

## Testing Structure

**Vitest Configuration:**
- Tests co-located with implementation (`*.test.ts`)
- Globals mode (no need to import `expect`, `describe`)
- Custom matchers in `test-utils.ts`
- Istanbul coverage reporting
- Node.js environment

**Commands:**
```bash
pnpm test       # Run all tests
pnpm test:watch # Watch mode
pnpm test:ui    # Vitest UI
```

**Coverage:**
- Reports in `coverage/` directory (excluded from git)
- Uploaded to Codecov in CI workflows

## Build Artifacts

Excluded from version control:
- `coverage/` - Test coverage reports
- `node_modules/` - Dependencies
- `*.js` - Compiled outputs (when needed)
- `tsconfig.tsbuildinfo` - TypeScript build cache
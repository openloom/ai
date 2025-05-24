---
trigger: always_on
---

# Git Workflow & CI/CD

## Commit Practices

### Viewing Changes
Use verbose flag to review changes while writing commit messages:
```bash
git commit -v
```

Benefits: Shows diff in editor, helps write accurate messages, final change verification.

### Commit Message Format
Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<optional scope>): <description>

<optional body>
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix  
- `docs`: Documentation changes
- `style`: Formatting changes (no functionality impact)
- `refactor`: Code changes that neither fix bugs nor add features
- `test`: Adding or correcting tests
- `chore`: Build process, dependencies, etc.

**Examples:**
```
feat(core): add response schema validation
fix(parameter-mapper): correct path parameter handling
docs: enhance AI guidance with interaction workflow
```

## CI/CD Workflows

### GitHub Actions
- **PR Validation**: Linting, type checking, tests, build verification, coverage
- **Plan Release**: Creates release PRs based on changes to main
- **Publish Release**: Tests, builds, publishes to npm with provenance
- **CI**: Runs on push events with linting/testing

### Standard Setup
```yaml
- uses: actions/checkout@v4
  with:
    fetch-depth: 0
- uses: wyvox/action-setup-pnpm@v3
  with:
    node-version: 18
```

### Environment Variables
- `GITHUB_TOKEN`: GitHub API access (auto-provided)
- `NPM_TOKEN`: npm publishing (repository secret)

### Coverage Reporting
```yaml
- name: Upload coverage to Codecov
  uses: codecov/codecov-action@v3
  with:
    files: './coverage/coverage-final.json'
```
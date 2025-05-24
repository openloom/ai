import typescript from '@typescript-eslint/eslint-plugin';
import typescriptParser from '@typescript-eslint/parser';
import prettier from 'eslint-config-prettier';
import * as importPlugin from 'eslint-plugin-import';
import fileExtensionPlugin from './.eslint/require-file-extension.js';

// Configure import plugin rules
const importConfig = {
  plugins: {
    import: importPlugin,
  },
  rules: {
    // Import sorting and organization (these support auto-fix)
    'import/order': [
      'error',
      {
        groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
        'newlines-between': 'always',
        alphabetize: {
          order: 'asc',
          caseInsensitive: true,
        },
      },
    ],
    'import/no-duplicates': 'error',
    'import/newline-after-import': 'error',
    'import/consistent-type-specifier-style': ['error', 'prefer-top-level'],
    'import/no-unresolved': 'off', // TypeScript handles this better
  },
};

// Custom rule to enforce the "No Mocks Policy"
const noMocksPlugin = {
  rules: {
    'no-mocks': {
      meta: {
        type: 'suggestion',
        docs: {
          description: 'Enforces the "No Mocks Policy" by banning mocking APIs',
          category: 'Best Practices',
          recommended: true,
        },
        messages: {
          noMocking:
            'Mocking is not allowed (No Mocks Policy). Use real implementations with controlled inputs instead.',
          noSpying:
            'Spying on objects is not allowed (No Mocks Policy). Test observable behavior directly instead.',
          noDefineProperty:
            'Using Object.defineProperty in tests is not allowed (No Mocks Policy). Create proper test fixtures instead.',
        },
      },
      create(context) {
        return {
          // Ban vi.mock calls
          'CallExpression[callee.object.name="vi"][callee.property.name="mock"]'(node) {
            context.report({
              node,
              message:
                'Mocking modules is not allowed (No Mocks Policy). Use real implementations with controlled inputs instead.',
            });
          },
          // Ban vi.fn calls
          'CallExpression[callee.object.name="vi"][callee.property.name="fn"]'(node) {
            context.report({
              node,
              message:
                'Mock functions are not allowed (No Mocks Policy). Use real implementations with controlled inputs instead.',
            });
          },
          // Ban vi.spyOn calls
          'CallExpression[callee.object.name="vi"][callee.property.name="spyOn"]'(node) {
            context.report({
              node,
              message:
                'Spying on objects is not allowed (No Mocks Policy). Test observable behavior directly instead.',
            });
          },
          // Ban jest.mock calls
          'CallExpression[callee.object.name="jest"][callee.property.name="mock"]'(node) {
            context.report({
              node,
              message:
                'Mocking modules is not allowed (No Mocks Policy). Use real implementations with controlled inputs instead.',
            });
          },
          // Ban jest.fn calls
          'CallExpression[callee.object.name="jest"][callee.property.name="fn"]'(node) {
            context.report({
              node,
              message:
                'Mock functions are not allowed (No Mocks Policy). Use real implementations with controlled inputs instead.',
            });
          },
          // Ban jest.spyOn calls
          'CallExpression[callee.object.name="jest"][callee.property.name="spyOn"]'(node) {
            context.report({
              node,
              message:
                'Spying on objects is not allowed (No Mocks Policy). Test observable behavior directly instead.',
            });
          },
          // Ban Object.defineProperty for test doubles
          'CallExpression[callee.object.name="Object"][callee.property.name="defineProperty"]'(
            node,
          ) {
            // Only flag in test files
            if (
              context.getFilename().includes('.test.') ||
              context.getFilename().includes('.spec.')
            ) {
              context.report({
                node,
                messageId: 'noDefineProperty',
              });
            }
          },

          // Replace message strings with messageId references for other rules
          'CallExpression[callee.object.name="vi"][callee.property.name="mock"]'(node) {
            context.report({
              node,
              messageId: 'noMocking',
            });
          },
          'CallExpression[callee.object.name="vi"][callee.property.name="fn"]'(node) {
            context.report({
              node,
              messageId: 'noMocking',
            });
          },
          'CallExpression[callee.object.name="vi"][callee.property.name="spyOn"]'(node) {
            context.report({
              node,
              messageId: 'noSpying',
            });
          },
          'CallExpression[callee.object.name="jest"][callee.property.name="mock"]'(node) {
            context.report({
              node,
              messageId: 'noMocking',
            });
          },
          'CallExpression[callee.object.name="jest"][callee.property.name="fn"]'(node) {
            context.report({
              node,
              messageId: 'noMocking',
            });
          },
          'CallExpression[callee.object.name="jest"][callee.property.name="spyOn"]'(node) {
            context.report({
              node,
              messageId: 'noSpying',
            });
          },
        };
      },
    },
  },
};

// Enable reporting of unused eslint-disable directives
const reportUnusedDisableDirectives = { linterOptions: { reportUnusedDisableDirectives: true } };

export default [
  // Base config that applies to all files
  reportUnusedDisableDirectives,
  // Import rules (applied to all files)
  importConfig,

  // Apply TypeScript plugin's recommended configuration for core package
  {
    files: ['packages/core/**/*.ts', 'tests/**/*.ts'],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        projectService: true,
      },
    },
    plugins: {
      '@typescript-eslint': typescript,
      'no-mocks': noMocksPlugin,
      'file-extension': fileExtensionPlugin,
    },
    rules: {
      // Using TypeScript ESLint plugin's recommended, strict, and strict-type-checked rules as a base
      ...typescript.configs['recommended'].rules,
      ...typescript.configs['strict'].rules,
      ...typescript.configs['strict-type-checked'].rules,
      ...typescript.configs['stylistic-type-checked'].rules,

      '@typescript-eslint/no-invalid-void-type': ['error', { allowAsThisParameter: true }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      // Additional strict rules
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'always'],
      'no-console': ['warn', { allow: ['warn', 'error', 'info', 'debug'] }],

      // Additional TypeScript specific rules

      // TypeScript-specific rules
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/explicit-function-return-type': [
        'error',
        {
          allowExpressions: true,
          allowHigherOrderFunctions: true,
          allowTypedFunctionExpressions: true,
        },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        {
          prefer: 'type-imports',
          disallowTypeAnnotations: true,
        },
      ],
      '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
      '@typescript-eslint/prefer-nullish-coalescing': 'error',
      '@typescript-eslint/prefer-optional-chain': 'error',
      '@typescript-eslint/prefer-ts-expect-error': 'error',
      '@typescript-eslint/no-unnecessary-condition': 'error',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        {
          'ts-expect-error': 'allow-with-description',
          minimumDescriptionLength: 5,
        },
      ],

      // Environment specific rules
      'no-undef': 'off', // TypeScript already handles this better
      'no-console': ['warn', { allow: ['warn', 'error', 'info', 'debug'] }],

      // No Mocks Policy enforcement
      'no-mocks/no-mocks': 'error',
      
      // Require file extensions in imports
      'file-extension/require-extension': 'error',
    },
  },

  // Ignore patterns for specific files and directories
  {
    ignores: [
      'node_modules/**',
      '**/node_modules/**',
      '**/dist/**',
      '.vite/**',
      '**/coverage/**',
      '*.js',
      '*.mjs',
      '*.cjs',
      'eslint.config.js',
    ],
  },

  // Apply Prettier config at the end to override formatting rules
  // Apply TypeScript plugin's configuration for demo package
  {
    files: ['packages/demo/**/*.ts', 'packages/demo/**/*.tsx'],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        project: './packages/demo/tsconfig.json',
      },
    },
    plugins: {
      '@typescript-eslint': typescript,
      import: importPlugin,
      'no-mocks': noMocksPlugin,
      'file-extension': fileExtensionPlugin,
    },
    rules: {
      ...typescript.configs['recommended'].rules,
      ...typescript.configs['strict-type-checked'].rules,
      // Additional TypeScript specific rules

      // Less strict rules for demo package
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/restrict-template-expressions': 'off',
      '@typescript-eslint/unbound-method': 'off',
      'no-console': 'off',

      // No Mocks Policy enforcement
      'no-mocks/no-mocks': 'error',
      
      // Require file extensions in imports
      'file-extension/require-extension': 'error',
    },
  },

  prettier,
];

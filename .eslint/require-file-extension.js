/**
 * Custom ESLint rule to enforce correct file extensions in relative imports
 */
import fs from 'node:fs';
import path from 'node:path';

export default {
  rules: {
    'require-extension': {
      meta: {
        type: 'problem',
        docs: {
          description: 'Enforce correct file extensions in imports: require extensions and use .ts instead of .js',
          category: 'Best Practices',
          recommended: true,
        },
        fixable: 'code',
        messages: {
          missingExtension: 'File extension is required in relative imports. Add ".ts" to the import path.',
          wrongExtension: 'Using .js extension for TypeScript files is not supported with --experimental-strip-types. Use .ts extension instead.',
        },
        schema: [],
      },
      create(context) {
        function checkForTsFile(importPath, currentFilePath) {
          // Resolve the imported path relative to the current file
          const resolvedPath = path.resolve(path.dirname(currentFilePath), importPath);
          
          // Check if a .ts file exists at the same location
          const tsPath = resolvedPath + '.ts';
          return fs.existsSync(tsPath);
        }
        
        return {
          ImportDeclaration(node) {
            const source = node.source.value;
            const currentFilePath = context.getFilename();
            
            // Only check relative imports (starting with ./ or ../)
            if (source.startsWith('./') || source.startsWith('../')) {
              // Case 1: No extension at all
              if (!path.extname(source)) {
                // Check if a .ts file exists at this path
                if (checkForTsFile(source, currentFilePath)) {
                  context.report({
                    node,
                    messageId: 'missingExtension',
                    fix(fixer) {
                      return fixer.replaceText(
                        node.source,
                        `'${source}.ts'`
                      );
                    }
                  });
                }
              }
              // Case 2: Using .js extension when should be .ts
              else if (source.endsWith('.js')) {
                // Check if a .ts file exists with the same name (without .js)
                const pathWithoutExtension = source.slice(0, -3);
                if (checkForTsFile(pathWithoutExtension, currentFilePath)) {
                  context.report({
                    node,
                    messageId: 'wrongExtension',
                    fix(fixer) {
                      return fixer.replaceText(
                        node.source,
                        `'${pathWithoutExtension}.ts'`
                      );
                    }
                  });
                }
              }
            }
          }
        };
      },
    },
  },
};

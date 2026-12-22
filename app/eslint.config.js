import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'dist-live', 'coverage']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat['recommended-latest'],
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2023,
      globals: globals.browser,
    },
    rules: {
      // Pieces of information are never joined with a mark: each gets a place of its own.
      'no-restricted-syntax': [
        'error',
        ...['Literal[value=/[·•|]/]', 'TemplateElement[value.raw=/[·•|]/]', 'JSXText[value=/[·•|]/]'].map((selector) => ({
          selector,
          message: 'Facts are not joined with a dot or a bar. Show them with <Facts> or give each its own place.',
        })),
      ],
    },
  },
])

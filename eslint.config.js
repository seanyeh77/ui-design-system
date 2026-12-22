import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
// The repo's own rules, from source (Node strips the types): templates are copied into projects, so they must pass.
import ui from './packages/eslint-plugin-ui/src/index.ts';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', 'site/**', 'packages/ui/previews/**', 'labs/**', '**/*.html'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'no-var': 'error',
      'prefer-const': 'error',
      'object-shorthand': 'error',
      'prefer-arrow-callback': 'error',
      'prefer-template': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  { ...ui.configs.recommended, files: ['packages/blocks/src/**/*.tsx', 'packages/ui/src/**/*.{stories,preview}.tsx'] },
  // The components' own text follows the no-special-characters rule too (tests keep their fixtures).
  {
    files: ['packages/ui/src/**/*.{ts,tsx}'],
    ignores: ['**/*.test.{ts,tsx}', '**/generated/**', 'packages/ui/src/test/**'],
    plugins: { ui },
    rules: { 'ui/no-special-chars': 'error' },
  },
  // One place measures: watchSize and useWidth ignore a hidden element (width 0), which hand-written effects forget.
  // One place drags dividers. The other gestures that capture the pointer say so with an eslint-disable comment.
  {
    files: ['packages/ui/src/**/*.{ts,tsx}'],
    ignores: ['**/*.test.{ts,tsx}', 'packages/ui/src/internal/util.tsx', 'packages/ui/src/internal/divider.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "NewExpression[callee.name='ResizeObserver']",
          message:
            'Use watchSize or useWidth (internal/util): they keep the last measure while the element is hidden. resizeObserver only for what is not a width.',
        },
        {
          selector: "CallExpression[callee.property.name='setPointerCapture']",
          message:
            'Use useDivider (internal/divider) for a divider: it brings the drag, the click steps, the double-click, the keys and role="separator". Another gesture: disable this line and say which one.',
        },
      ],
    },
  },
  // Stories and previews frame their examples with plain padding and font sizes; the templates, which projects copy, get the full set.
  { files: ['packages/ui/src/**/*.{stories,preview}.tsx'], rules: { 'ui/no-raw-size': 'off' } },
);

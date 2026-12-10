import { fileURLToPath } from 'node:url';
import { defineConfig } from 'tsdown';

/** Modules without React: no 'use client', so @seanyeh77/ui/format works in server code. */
const SERVER_SAFE = /\/src\/(format|format-entry|i18n)\.ts$/;

export default defineConfig([
  {
    // npm: ES modules with types, one file per source module (unbundle), so a bundler keeps only the components a
    // page imports. React and Base UI stay external.
    // format-entry (@seanyeh77/ui/format): the React-free helpers, usable in server components; index re-exports the same modules.
    entry: { index: 'src/index.ts', 'format-entry': 'src/format-entry.ts' },
    unbundle: true,
    format: 'esm',
    // neutral: keep process.env.NODE_ENV for the consumer's bundler to replace (browser would inline it as development).
    platform: 'neutral',
    target: 'es2022',
    dts: true,
    sourcemap: true,
    clean: true,
    deps: { neverBundle: [/^react($|\/)/, /^react-dom($|\/)/, /^@base-ui\//, /^@seanyeh77\/tokens($|\/)/] },
    // The components need the browser: frameworks with server components must treat every module but the format
    // helpers as client code.
    outputOptions: { banner: (chunk) => (chunk.moduleIds.every((id) => SERVER_SAFE.test(id)) ? '' : "'use client';") },
  },
  {
    // Pages without a build step: everything, React included, as window.UI.
    entry: { bundle: 'src/iife.ts' },
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    sourcemap: true,
    clean: false,
    deps: { alwaysBundle: [/.*/] },
    define: { 'process.env.NODE_ENV': '"production"', __UI_DEV__: 'true' },
    // Every icon is inline here: the icon store reads names-inline.ts, which loads nothing, in place of names.ts and its
    // one dynamic import per icon.
    plugins: [
      {
        name: 'icons-inline',
        resolveId: (id: string, importer?: string) =>
          id === './names' && importer?.endsWith('/icons/store.ts') ? fileURLToPath(new URL('src/icons/names-inline.ts', import.meta.url)) : null,
      },
      // CodeMirror stays out of bundle.js: CodeEditor loads dist/codemirror.js (the next build) with a <script> from the
      // folder of bundle.js, in place of the dynamic import of its own module.
      {
        name: 'codemirror-script',
        resolveId: (id: string, importer?: string) =>
          id === './load' && importer?.endsWith('/CodeEditor/CodeEditor.tsx')
            ? fileURLToPath(new URL('src/components/CodeEditor/load-script.ts', import.meta.url))
            : null,
      },
    ],
    outputOptions: { entryFileNames: '[name].js' },
  },
  {
    // dist/codemirror.js: CodeEditor's CodeMirror module for pages on bundle.js (window.UICodeMirror), loaded on first use.
    entry: { codemirror: 'src/components/CodeEditor/cm-iife.ts' },
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    sourcemap: true,
    clean: false,
    deps: { alwaysBundle: [/.*/] },
    outputOptions: { entryFileNames: '[name].js' },
  },
]);

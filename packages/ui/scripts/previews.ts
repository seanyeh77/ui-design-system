// Writes previews/<Name>.html, one stand-alone page per components/<Name>/<Name>.preview.tsx: the previews of the docs
// site, the pages of the visual comparison and the cards of the Design System artifact. A page runs its preview on
// dist/bundle.js (window.React, window.ReactDOM, window.UI) as a page without a build step does, so it tests the bundle
// too. Part of `pnpm build` (postbuild.ts imports it); on its own: node scripts/previews.ts
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build, type Plugin } from 'esbuild';

/** What a preview exports as `dsCard`: its card's group (packages/cli/src/usage.ts) and height, and the page's body style. */
interface Card {
  group?: string;
  height: number;
  bodyStyle?: string;
}

const root = new URL('../', import.meta.url);
const components = new URL('src/components/', root);
const out = new URL('previews/', root);

/** React and the components come from the page's globals; every other import (a preview's own sample data) is bundled. */
const globals: Plugin = {
  name: 'globals',
  setup(b) {
    b.onResolve({ filter: /^react$|^\.\.\/\.\.\/index$/ }, ({ path }) => ({ path: path === 'react' ? 'React' : 'UI', namespace: 'global' }));
    b.onLoad({ filter: /.*/, namespace: 'global' }, ({ path }) => ({ contents: `module.exports = window.${path};` }));
  },
};

/** The dsCard line. It is read as text, because it is plain data and running the module would need a browser. */
function cardOf(name: string, src: string): Card {
  const literal = /^export const dsCard = (\{.*\});$/m.exec(src)?.[1];
  if (!literal) throw new Error(`${name}.preview.tsx: export const dsCard = { group: 'Data', height: 400 }; on one line`);
  return new Function(`return ${literal}`)() as Card;
}

const page = (name: string, card: Card, script: string) => `<!-- @dsCard ${card.group ? `group="${card.group}" ` : ''}height=${card.height} -->
<!doctype html>
<html lang="zh-Hant">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${name}</title>
<link rel="stylesheet" href="../dist/fonts.css"><link rel="stylesheet" href="../dist/tokens.css"><link rel="stylesheet" href="../dist/styles.css">
<style>body{margin:0;padding:24px;font-family:var(--font-sans);color:var(--ink);background:var(--bg)}</style>
<script>try{var t=new URLSearchParams(location.search).get('theme');if(t)document.documentElement.setAttribute('data-theme',t);}catch(e){}</script>
<script src="../dist/bundle.js"></script>
</head>
<body${card.bodyStyle ? ` style="${card.bodyStyle}"` : ''}>
<div id="root"></div>
<script>
${script}</script>
</body>
</html>
`;

rmSync(out, { recursive: true, force: true });
mkdirSync(out);
const names = readdirSync(components).filter((n) => existsSync(new URL(`${n}/${n}.preview.tsx`, components)));
await Promise.all(
  names.map(async (name) => {
    const dir = new URL(`${name}/`, components);
    const card = cardOf(name, readFileSync(new URL(`${name}.preview.tsx`, dir), 'utf8'));
    const { outputFiles } = await build({
      stdin: {
        contents: `import Preview from './${name}.preview';\nwindow.ReactDOM.createRoot(document.getElementById('root')).render(<Preview />);`,
        loader: 'tsx',
        resolveDir: fileURLToPath(dir),
      },
      plugins: [globals],
      bundle: true,
      write: false,
      format: 'iife',
      platform: 'browser',
      target: 'es2022',
      charset: 'utf8',
      // The bundle has no JSX runtime: elements are made with window.React.
      jsx: 'transform',
      jsxFactory: 'window.React.createElement',
      jsxFragment: 'window.React.Fragment',
      tsconfigRaw: {},
    });
    writeFileSync(new URL(`${name}.html`, out), page(name, card, outputFiles[0].text));
  }),
);
console.log(`previews: ${names.length} pages`);

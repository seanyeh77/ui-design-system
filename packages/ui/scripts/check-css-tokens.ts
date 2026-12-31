// Fails when a style file (every file src/styles.css lists) writes a literal where a token exists: a font size in px (the text-* scale), a z-index number
// (the z-* layers), or a transition or animation duration or easing that equals a dur-* or ease-* token.
// A deliberate one-off keeps its literal with `/* token-exempt: reason */` on the same line.
// Also fails when a .css file under src/components or src/styles is missing from src/styles.css, and when a rule has a
// -webkit- property after its standard one, or -webkit-backdrop-filter without backdrop-filter: a minifier
// (lightningcss) keeps only the last of the pair, so the standard one must come last (checked in the built CSS too).
// Also fails when a rule in @media or @container is written before the same selector's plain rule that sets the same
// property: the later one wins, so the narrow layout never shows (Section's summary under its title).
// Also fails when a @media or @container width is not one of docs/layout.md's widths (WIDTHS below), so no new one slips in.
// Also fails when a rule uses radius-xs to radius-lg without corner-shape: var(--corner-smooth) (the smooth corner), or
// inherits a radius without inheriting its shape.
// Run: node scripts/check-css-tokens.ts [file] (part of `pnpm test`).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { styleFiles } from './styles.ts';

interface Token {
  name: string;
  value: string;
}
const root = new URL('../', import.meta.url);
const tokens: { motion: { tokens: Token[] } } = JSON.parse(readFileSync(new URL('../tokens/tokens.json', root), 'utf8'));

const ms = (v: string) => Math.round(parseFloat(v) * (v.endsWith('ms') ? 1 : 1000));
const durations = new Map<number, string>();
const easings = new Map<string, string>();
for (const t of tokens.motion.tokens) {
  if (t.name.startsWith('dur-')) durations.set(ms(t.value), t.name);
  else if (t.name.startsWith('ease-')) easings.set(t.value.replace(/\s+/g, ''), t.name);
}

const problems: string[] = [];
const listed = styleFiles().map((f) => f.path);
const files = process.argv[2] ? [new URL(process.argv[2], `file://${process.cwd()}/`)] : listed.map((p) => new URL(`src/${p}`, root));
if (!process.argv[2]) {
  const src = new URL('src/', root);
  const onDisk = [
    ...readdirSync(new URL('styles/', src)).map((n) => `styles/${n}`),
    ...readdirSync(new URL('components/', src), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .flatMap((d) => readdirSync(new URL(`components/${d.name}/`, src)).map((n) => `components/${d.name}/${n}`)),
  ].filter((p) => p.endsWith('.css'));
  for (const p of onDisk) if (!listed.includes(p)) problems.push(`src/${p}: not in src/styles.css, so it is not built`);
}
for (const file of files) checkFile(file);
// A rule that sets width: 100% and side padding without box-sizing: border-box is wider than its parent by its padding
// (DonutChart's legend ran 8 px past a frameless card). Checked in every listed style file.
if (!process.argv[2])
  for (const f of listed) {
    const css = readFileSync(new URL(`src/${f}`, root), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const body = m[2];
      if (/(^|[;\s])width:\s*100%/.test(body) && /padding(-inline|-left|-right)?:\s*(?!0[;\s])[^;]+/.test(body) && !/box-sizing:\s*border-box/.test(body))
        problems.push(`src/${f}: ${m[1].trim()} sets width: 100% with padding but no box-sizing: border-box, so it is wider than its parent`);
      const radius = /border-radius:([^;]+)/.exec(body)?.[1] ?? '';
      if (/--radius-(xs|sm|chip|md|lg)\)/.test(radius) && !/corner-shape:\s*var\(--corner-smooth\)/.test(body))
        problems.push(`src/${f}: ${m[1].trim()} has a token radius but no corner-shape: var(--corner-smooth), so its corner is not smooth`);
      if (radius.trim() === 'inherit' && !/corner-shape:\s*inherit/.test(body))
        problems.push(`src/${f}: ${m[1].trim()} inherits its radius but not its corner-shape: add corner-shape: inherit`);
    }
  }
if (!process.argv[2]) {
  checkOrder();
  checkWidths();
}
// The built files, when there are any (pnpm check builds before it tests).
const css = new URL('dist/css/', root);
if (!process.argv[2] && existsSync(css))
  for (const file of [new URL('dist/styles.css', root), ...readdirSync(css).map((n) => new URL(n, css))])
    checkPrefixes(readFileSync(file, 'utf8'), file.pathname.split('/packages/ui/').pop() ?? '');

/** The widths (px) a layout may change at: the page's, then the ones of a component's own width (docs/layout.md). */
function checkWidths() {
  const WIDTHS = [600, 960, 1280, 480, 560, 640, 760];
  for (const f of listed) {
    const css = readFileSync(new URL(`src/${f}`, root), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [at] of css.matchAll(/@(?:media|container)[^{]*/g))
      for (const [, max, px] of at.matchAll(/(max-)?(?:width|inline-size)\s*(?::|[<>]=?)\s*(\d+(?:\.\d+)?)px/g)) {
        const w = Number(px) + (max ? 1 : 0);
        if (!WIDTHS.includes(w)) problems.push(`src/${f}: ${at.trim()} changes the layout at ${w} px. Use one of ${WIDTHS.join(', ')} (docs/layout.md)`);
      }
  }
}

/** Every rule of the listed files in cascade order: one in @media or @container must not be undone by a later plain rule
 *  with the same selector. */
function checkOrder() {
  // A shorthand also sets its longhands (padding undoes padding-left).
  const sets = (later: string, prop: string) => later === prop || prop.startsWith(`${later}-`) || (later === 'inset' && /^(top|right|bottom|left)$/.test(prop));
  const plain = new Map<string, { n: number; props: string[] }[]>();
  const inQuery: { n: number; selector: string; props: string[]; at: string; file: string }[] = [];
  let n = 0;
  const walk = (css: string, at: string, file: string) => {
    for (let i = 0, open = css.indexOf('{'); open >= 0; open = css.indexOf('{', i)) {
      const head = css.slice(i, open).split(';').pop()?.trim() ?? '';
      let end = open + 1;
      for (let depth = 1; depth && end < css.length; end++) depth += css[end] === '{' ? 1 : css[end] === '}' ? -1 : 0;
      const body = css.slice(open + 1, end - 1);
      if (/^@(media|container)/.test(head)) walk(body, head, file);
      else if (!head.startsWith('@') && !body.includes('{')) {
        const props = body
          .split(';')
          .filter((d) => d.includes(':') && !d.includes('!important'))
          .map((d) => d.slice(0, d.indexOf(':')).trim());
        for (const one of head.split(/,(?![^(]*\))/)) {
          const selector = one.trim().replace(/\s+/g, ' ');
          n++;
          if (at) inQuery.push({ n, selector, props, at, file });
          else plain.set(selector, [...(plain.get(selector) ?? []), { n, props }]);
        }
      }
      i = end;
    }
  };
  for (const f of listed) walk(readFileSync(new URL(`src/${f}`, root), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), '', f);
  for (const r of inQuery) {
    const lost = r.props.filter((p) => (plain.get(r.selector) ?? []).some((q) => q.n > r.n && q.props.some((l) => sets(l, p))));
    if (lost.length)
      problems.push(
        `src/${r.file}: ${r.selector} in ${r.at} sets ${lost.join(', ')}, but a later plain rule sets it again and wins: move the ${r.at.split(' ')[0]} block after it`,
      );
  }
}

/** Each rule block: a -webkit- property comes before its standard one, and -webkit-backdrop-filter has one. */
function checkPrefixes(
  css: string,
  name: string,
  report: (index: number, message: string) => void = (_index, message) => {
    problems.push(`${name}: ${message}`);
  },
) {
  const code = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  for (const block of code.matchAll(/\{[^{}]*\}/g)) {
    for (const m of block[0].matchAll(/(?<![-\w])-webkit-([\w-]+)\s*:/g)) {
      const standard = new RegExp(`(?<![-\\w])${m[1]}\\s*:`).exec(block[0]);
      const at = (block.index ?? 0) + (m.index ?? 0);
      if (standard && standard.index < (m.index ?? 0)) report(at, `-webkit-${m[1]} after ${m[1]}: put it first, or a minifier drops ${m[1]}`);
      if (!standard && m[1] === 'backdrop-filter') report(at, '-webkit-backdrop-filter without backdrop-filter: add the standard property after it');
    }
  }
}

function checkFile(file: URL) {
  const css = readFileSync(file, 'utf8');
  const name = file.pathname.split('/src/').pop();
  const lines = css.split('\n');
  const lineAt = (index: number) => css.slice(0, index).split('\n').length;
  const report = (index: number, message: string) => {
    const n = lineAt(index);
    if (!lines[n - 1].includes('token-exempt:')) problems.push(`${name}:${n}: ${message}`);
  };

  checkPrefixes(css, name ?? '', report);
  // Comments out, same length, so positions still match lines.
  const code = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  for (const m of code.matchAll(/(?<![-\w])(font-size|z-index|transition|transition-duration|animation|animation-duration)\s*:\s*([^;{}]*)/g)) {
    const [, prop, value] = m;
    const at = (m.index ?? 0) + m[0].indexOf(value);
    if (prop === 'font-size') {
      for (const px of value.matchAll(/(?<![\w.-])\d*\.?\d+px\b/g))
        report(at + (px.index ?? 0), `font-size ${px[0]}: use var(--text-*) (text scale in tokens.json)`);
    } else if (prop === 'z-index') {
      // calc(var(--z-modal) + 1) is an offset from a layer; only a bare number is a literal layer.
      if (/^\s*-?\d+\s*$/.test(value)) report(at, `z-index ${value.trim()}: use var(--z-*) (layer scale in tokens.json)`);
    } else {
      for (const t of value.matchAll(/(?<![\w.-])(\d*\.?\d+)(ms|s)\b/g)) {
        const name = durations.get(ms(t[0]));
        if (name) report(at + (t.index ?? 0), `${prop} ${t[0]}: use var(--${name})`);
      }
      for (const e of value.matchAll(/cubic-bezier\([^)]*\)/g)) {
        const name = easings.get(e[0].replace(/\s+/g, ''));
        if (name) report(at + (e.index ?? 0), `${prop} ${e[0]}: use var(--${name})`);
      }
    }
  }
}

if (problems.length) {
  console.error(
    `${problems.length} problem(s) in the style files:\n${problems.join('\n')}\nUse the token, or add /* token-exempt: reason */ on the line for a deliberate one-off; put a -webkit- property before its standard one.`,
  );
  process.exit(1);
}
console.log(`${files.length} style files: font sizes, z-index, durations and easings use tokens; -webkit- properties come first.`);

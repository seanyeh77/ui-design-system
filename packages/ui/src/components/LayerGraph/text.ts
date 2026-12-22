import { tr } from '../../i18n';
import { format } from '../../format';
import { codeSpans } from '../../internal/codeSpans';

// The texts of the diagram: how wide they are, measured on a canvas before anything is drawn, and where they wrap.

// Label width before layout: text in the sans font, `code` and numbers in the mono font, as labelParts draws them.
let measure: CanvasRenderingContext2D | null | undefined;
const NUM = /(\d[\d,.]*)/;

/** A label in pieces: `code` (read the same way as CodeText, by codeSpans) and numbers are mono, the rest sans. */
export function labelPieces(text: string): { mono: boolean; text: string }[] {
  return codeSpans(text).flatMap((s) =>
    s.code
      ? [{ mono: true, text: s.text }]
      : s.text
          .split(NUM)
          .map((t, i) => ({ mono: i % 2 === 1, text: t }))
          .filter((p) => p.text !== ''),
  );
}

/** A label with a number: {n} in a string, or a function of the number; the number comes back as \u0001 (monoNums). */
export function withNum(label: string | ((n: number) => string) | undefined, n: number, fallback: (n: number) => string): string {
  if (typeof label === 'function') {
    const t = label(n);
    for (const s of [format.number(n), String(n)]) if (t.includes(s)) return t.replace(s, '\u0001');
    return t;
  }
  return (label ?? fallback(n)).replace('{n}', '\u0001');
}

/** The default for one (「1 call」) where the language has its own word for it, else the {n} form. */
export function byCount(n: number, one: string, many: string): string {
  const t = n === 1 ? tr(one) : '';
  return t && t !== one ? t : tr(many);
}

/** A canvas to measure text on, or null where there is none (jsdom without a canvas package): widths are then estimated. */
function canvas2d(): CanvasRenderingContext2D | null {
  return typeof CanvasRenderingContext2D === 'function' ? document.createElement('canvas').getContext('2d') : null;
}

/** The width of text in a font (`600 13px` and mono or sans), measured on a canvas. */
export function textWidth(text: string, size: number, code: boolean): number {
  if (measure === undefined) measure = canvas2d();
  const c = measure;
  if (!c) return text.length * size * 0.6;
  const cs = getComputedStyle(document.documentElement);
  c.font = `600 ${size}px ` + ((code ? cs.getPropertyValue('--font-mono') : cs.getPropertyValue('--font-sans')) || 'sans-serif');
  return c.measureText(text).width;
}

export function labelWidth(text: string): number {
  const parts = labelPieces(text);
  if (measure === undefined) measure = canvas2d();
  const c = measure;
  if (!c) return text.length * 9;
  const cs = getComputedStyle(document.documentElement);
  const sans = cs.getPropertyValue('--font-sans') || 'sans-serif';
  const mono = cs.getPropertyValue('--font-mono') || 'monospace';
  return parts.reduce((w, p) => {
    c.font = '600 12px ' + (p.mono ? mono : sans);
    return w + c.measureText(p.text).width;
  }, 0);
}

/** The label on 1 line, then wrapped onto 2, 3 and 4 lines as evenly as it goes. Breaks between Chinese characters
 *  and at spaces; never inside `code`, a word or a number, between a number and the word after it, before a closing
 *  mark or after an opening one. */
export function wraps(text: string): string[][] {
  const atoms: string[] = [];
  for (const t of text.match(/`[^`]+`|[A-Za-z0-9_./:#@-]+|\s+|[\s\S]/gu) ?? []) {
    const prev = atoms[atoms.length - 1];
    // A number keeps the word after it (「3 次」).
    const unit = /\d\s*$/.test(prev ?? '') && !/^[A-Za-z0-9_]/.test(t);
    if (prev != null && (unit || /^[）」』、，。：；！？)\],;!?]/.test(t) || /[（「『([]$/.test(prev))) atoms[atoms.length - 1] = prev + t;
    else atoms.push(t);
  }
  const fill = (max: number) => {
    const lines: string[] = [];
    let cur = '';
    for (const a of atoms) {
      if (/^\s+$/.test(a)) {
        if (cur) cur += a;
        continue;
      }
      if (cur && labelWidth(cur.trimEnd() + a) > max) {
        lines.push(cur.trimEnd());
        cur = a;
      } else cur += a;
    }
    if (cur.trim()) lines.push(cur.trimEnd());
    return lines;
  };
  const full = labelWidth(text);
  const out: string[][] = [[text]];
  for (let n = 2; n <= 4; n++) {
    // The narrowest width that still needs no more than n lines.
    let lo = Math.max(...atoms.filter((a) => a.trim()).map(labelWidth)) - 1;
    let hi = full;
    while (hi - lo > 1) {
      const mid = (lo + hi) / 2;
      if (fill(mid).length <= n) hi = mid;
      else lo = mid;
    }
    const lines = fill(hi);
    if (lines.length > out[out.length - 1].length) out.push(lines);
  }
  return out;
}

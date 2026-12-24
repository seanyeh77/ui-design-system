import * as React from 'react';
import { PreviewCard } from '@base-ui/react/preview-card';
import { InlineCode, type OnRef, type RefHref } from '../InlineCode/InlineCode';
import { announce } from '../../announce';
import { tr } from '../../i18n';
import { cssZoom, cx, monoNums, useNarrow } from '../../internal/util';
import { devWarn } from '../../internal/dev';
import { CHECK } from '../../icons/Icon';
import { IconButton } from '../IconButton/IconButton';
import { useCopied } from '../../internal/useCopied';
import { FloatingPanel } from '../../internal/FloatingPanel';
import { findTerms, termPattern, withTerms, type TermDef, type TermHit, type TermsMark } from '../../internal/terms';
import { LANGUAGE_NAMES, languageOf, tokenize as builtIn, type Tokenizer } from './tokens';
import { includeIcons } from '../../icons/store';
import phCopy from '../../icons/ph/copy';
import phKeyboard from '../../icons/ph/keyboard';

includeIcons(phCopy, phKeyboard);

/** A line's indentation, said after its number: a screen reader drops leading spaces, and in Python or YAML
 * the indentation is the structure (which `if` a line belongs to). Tabs and spaces are said apart. */
function indentText(line: string): string {
  const lead = /^[ \t]*/.exec(line)?.[0] ?? '';
  if (!lead || lead.length === line.length) return '';
  const tabs = lead.split('\t').length - 1;
  const spaces = lead.length - tabs;
  return (
    tr('，') +
    (tabs && spaces ? tr('縮排 {a} 個 tab、{b} 格', { a: tabs, b: spaces }) : tabs ? tr('縮排 {n} 個 tab', { n: tabs }) : tr('縮排 {n} 格', { n: spaces }))
  );
}

/** A name in the code that is a link, e.g. a call to a function defined elsewhere. */
export interface CodeLink {
  /** Line number, counted from `start` like `target`. */
  line: number;
  /** The name exactly as it is in the code, e.g. `runtime.deploy`: the whole dotted name, never only its last part. */
  text: string;
  /** Column where `text` starts, from 1, in characters (Unicode code points). Without it, the first whole `text` on the
   *  line. Convert byte or UTF-16 offsets before passing them. */
  col?: number;
  /** Where the link goes. Ctrl or ⌘ + click (or Enter) follows it when there is no `onLink`; Shift + click and the
   *  middle button open it in a new tab or window. */
  href?: string;
  /** Read by screen readers instead of the name, and the native tooltip when there is no `preview`, e.g.
   *  「runtime.deploy，定義在 harness/runtime.py:591」. */
  label?: string;
}

export interface CodeViewProps<L extends CodeLink = CodeLink> {
  /** The source text. */
  code: string;
  /** Number of the first line. Default 1. */
  start?: number;
  /** A line or [from, to] to mark. On phones only these lines and `context` lines either side show at first. */
  target?: number | [number, number];
  /** Lines shown either side of the target on phones. Default 2. */
  context?: number;
  /** Path in the header; its extension picks the language. */
  file?: string;
  /** Makes the file name in the header a link. */
  fileHref?: string;
  /** Called when the file name in the header is pressed (a link in an app without URLs). */
  onFile?: (e: React.MouseEvent<HTMLElement>) => void;
  /** Header text when there is no file. */
  title?: string;
  /** 'c' | 'js' | 'py' | 'sh' | 'plain', or any language your tokenizer knows. Default: from the file extension. */
  language?: string;
  /** The language, as plain muted text at the right of the header (C is 「C 語言」); false hides it. */
  languageLabel?: string | false;
  /** false: no syntax colors. */
  highlight?: boolean;
  /** Ground and colours of the code: the page theme's (default) or deep black and pure white ('contrast'). A page sets it for every code view with data-code-theme on <html>. */
  codeTheme?: 'page' | 'contrast';
  /** Replaces the built-in highlighter, e.g. one built on Shiki that returns the same token classes. */
  tokenizer?: Tokenizer;
  /** Paths in comments and strings (docs/design/ring.md, src/app.c:86) become links: the link of a path, or undefined
   *  for none. Same as CodeText's refHref. */
  refHref?: RefHref;
  /** A plain click on a path in the code (the default navigation is prevented); with refHref, Ctrl, ⌘ or Shift still
   *  opens the link. */
  onRef?: OnRef;
  /** Names in the code that are links. Dotted underline; Ctrl or ⌘ + click opens one (a plain click only selects
   *  text; on touch screens a tap opens it). With links the code is one Tab stop: ↑ ↓ move by line, ← → between
   *  links, Enter opens, Esc goes back to the line. A link that does not match the code is left out, with a
   *  warning in development. */
  links?: readonly L[];
  /** Opening a link (Ctrl or ⌘ + click, a tap, or Enter), with the same object you passed in `links`. The default
   *  navigation is prevented. */
  onLink?: (link: L, e: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>) => void;
  /** A small card under a link after the pointer or the keyboard focus rests on it for 500 ms, e.g. the name, where it
   *  is defined and the first line of its doc comment. */
  preview?: (link: L) => React.ReactNode;
  /** Words in comments and strings that get an explanation: a dashed underline, and the card after the pointer rests
   *  on the word for 500 ms, or on Enter. Whole words, case-sensitive; names in the code are never marked, and a name
   *  link or a path wins at the same spot. ← → stop on them as on links. */
  terms?: readonly TermDef[];
  /** 'first' (default): each word only where it first appears in the file. 'all': everywhere. */
  termsMark?: TermsMark;
  /** Scrolls inside the box and keeps the target in view, e.g. '420px'. */
  maxHeight?: string;
  /** Where sections start, e.g. each function: [ and ] jump to the previous and next one (CB), and the section's
   *  name is read out with its line. Lines count from start, like target. */
  sections?: { line: number; label: string }[];
  /** false: no line numbers, for short snippets nobody refers to by line (Markdown code blocks). Screen readers still
   *  hear 「第 n 行」. Default true. */
  lineNumbers?: boolean;
  /** true (default): the header row (file or title, language, buttons). 'float': no row; the language and the
   *  buttons float at the top right while the pointer is over the code or focus is in it (always on touch screens),
   *  for a page that already shows the file, such as a breadcrumb above. false: nothing. `file` still picks the
   *  language either way. */
  header?: boolean | 'float';
  /** A small copy icon at the right of the header: copies the whole code and turns into a check for 2 s. Shows the
   *  header even without file or title. Default false. */
  copy?: boolean;
  /** Called after copying, with the text. */
  onCopy?: (text: string) => void;
  /** Copying failed (the browser does not allow the clipboard): say so, for example in a Toast. */
  onCopyError?: () => void;
  /** The reader clicked a line, or moved to one with ↑ ↓ (also Home, End, PageUp, PageDown, [ ]): `how` says which.
   *  Dragging to select text is not a move and does not call it. Given this, ↑ ↓ move by line even without links. */
  onLine?: (line: number, how: 'click' | 'key') => void;
  /** Marks a line, or a range of lines (`{ from, to }`, both included), for a moment, apart from `target` (both can
   *  show), e.g. while the pointer rests on an item that points at it. Scrolled with the least movement so the whole
   *  range is in view; a range taller than the view puts its first line at the top. Focus and selected text stay.
   *  null or undefined: none. */
  peek?: number | { from: number; to: number } | null;
  /** Extra class on the root element. */
  className?: string;
  /** focusTarget() moves keyboard and screen-reader focus to the target line. */
  ref?: React.Ref<CodeViewHandle>;
}

export interface CodeViewHandle {
  /** Focuses the first target line (scrolled into view); nothing happens without a target, or while the reader has
   *  text selected in the code (the selection stays). */
  focusTarget: () => void;
}

// Where a long line may wrap: after these, never inside them. Multi-character operators stay whole.
const OPS = /(->|::|==|!=|<=|>=|&&|\|\||\+\+|--|<<|>>|=>|\+=|-=|\*=|\/=)/;
const AFTER = /([,.([{;])/;

/** A piece of code with soft break points after commas, dots and opening brackets, and operators kept together. */
// A path in a comment or a string: folders and a file with an extension (docs/design/ring.md), or a file and line
// (app.c:86, src/app.c:86-90). A bare word with a dot (printf.h, v1.2) is not one.
const PATH_IN_CODE = /(?<![\w./-])((?:\.{1,2}\/)?(?:[\w.-]+\/)+[\w.-]+\.[A-Za-z0-9]+(?::\d+(?:-\d+)?)?|[\w.-]+\.[A-Za-z0-9]+:\d+(?:-\d+)?)(?![\w/])/g;

/** The paths in a comment or string as links (refHref, onRef); the rest stays text. */
function withPaths(text: string, refHref: RefHref | undefined, onRef: OnRef | undefined, tab?: number): React.ReactNode {
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const m of text.matchAll(PATH_IN_CODE)) {
    const v = m[1];
    const href = refHref ? refHref(v) || undefined : undefined;
    if (refHref ? !href : !onRef) continue;
    if (m.index > at) out.push(breakable(text.slice(at, m.index)));
    const click = onRef
      ? (e: React.MouseEvent<HTMLElement>) => {
          if (href && (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1)) return;
          e.preventDefault();
          onRef(v, e);
        }
      : undefined;
    // A link when it has an address; else a button, so the keyboard reaches it too.
    out.push(
      href ? (
        <a key={m.index} className="ui-cv-ref" href={href} onClick={click} tabIndex={tab}>
          {v}
        </a>
      ) : (
        <button key={m.index} type="button" className="ui-cv-ref" onClick={click} tabIndex={tab}>
          {v}
        </button>
      ),
    );
    at = m.index + v.length;
  }
  if (!out.length) return breakable(text);
  if (at < text.length) out.push(breakable(text.slice(at)));
  return out;
}

function breakable(text: string): React.ReactNode {
  if (!OPS.test(text) && !AFTER.test(text)) return text;
  const out: React.ReactNode[] = [];
  text.split(OPS).forEach((part, i) => {
    if (!part) return;
    if (i % 2) {
      out.push(
        <span key={i} className="ui-cv-op">
          {part}
        </span>,
        <wbr key={i + 'w'} />,
      );
      return;
    }
    part.split(AFTER).forEach((bit, k) => {
      if (!bit) return;
      out.push(bit);
      if (k % 2) out.push(<wbr key={i + '.' + k} />);
    });
  });
  return out;
}

interface Hit {
  from: number;
  to: number;
  /** Index in links. */
  i: number;
}

const NAME_CHAR = /[\p{L}\p{N}_$]/u;

/** UTF-16 index of a 1-based column counted in code points; -1 past the end. */
function colIndex(s: string, col: number): number {
  let i = 0;
  for (let c = 1; c < col; c++) {
    if (i >= s.length) return -1;
    i += (s.codePointAt(i) ?? 0) > 0xffff ? 2 : 1;
  }
  return i;
}

/** The first whole `text` on the line: not inside a longer name, and not the tail of a dotted one (x.runtime.deploy). */
function findName(s: string, text: string): number {
  for (let i = s.indexOf(text); i >= 0; i = s.indexOf(text, i + 1)) {
    const before = s[i - 1] ?? '';
    const after = s[i + text.length] ?? '';
    if (!NAME_CHAR.test(before) && before !== '.' && !NAME_CHAR.test(after)) return i;
  }
  return -1;
}

/** Each line's links, sorted, without overlaps; what does not match is left out with a development warning. */
function matchLinks(lines: string[], start: number, links: readonly CodeLink[] | undefined): Map<number, Hit[]> {
  const out = new Map<number, Hit[]>();
  links?.forEach((l, i) => {
    const s = lines[l.line - start];
    if (s == null) {
      devWarn(true, 'CodeView', `line ${l.line} is not in the code, so the link "${l.text}" was not added. Count line from start (${start}), as target does.`);
      return;
    }
    let from = -1;
    if (l.col != null) {
      const at = colIndex(s, l.col);
      if (at >= 0 && s.startsWith(l.text, at)) from = at;
      else
        devWarn(
          true,
          'CodeView',
          `line ${l.line} column ${l.col} is not "${l.text}", so the link was not added. Count col from 1 in characters; convert byte or UTF-16 offsets first.`,
        );
    } else {
      from = findName(s, l.text);
      devWarn(
        from < 0,
        'CodeView',
        `line ${l.line} has no whole "${l.text}", so the link was not added. Make text match the code exactly (the whole dotted name), or pass col.`,
      );
    }
    if (from < 0) return;
    const hit = { from, to: from + l.text.length, i };
    const list = out.get(l.line) ?? [];
    if (list.some((h) => h.from < hit.to && hit.from < h.to)) {
      devWarn(
        true,
        'CodeView',
        `"${l.text}" on line ${l.line} overlaps another link, so it was not added. For a name that appears twice on a line, pass col for the second one.`,
      );
      return;
    }
    list.push(hit);
    out.set(l.line, list);
  });
  for (const list of out.values()) list.sort((a, b) => a.from - b.from);
  return out;
}

/** True when the reader has text selected inside el. */
function selectedIn(el: Element | null): boolean {
  const sel = typeof window === 'undefined' ? null : window.getSelection();
  if (!el || !sel || sel.isCollapsed || !sel.rangeCount) return false;
  const r = sel.getRangeAt(0);
  return el.contains(r.startContainer) || el.contains(r.endContainer);
}

/** The selected code as plain text, one line per line; null when the selection is not in pre. */
function selectedCode(pre: HTMLElement): string | null {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
  const r = sel.getRangeAt(0);
  if (!pre.contains(r.commonAncestorContainer)) return null;
  const frag = r.cloneContents();
  frag.querySelectorAll('.ui-cv-num, .ui-visually-hidden').forEach((x) => x.remove());
  const rows = [...frag.querySelectorAll('[role="listitem"]')];
  return rows.length ? rows.map((x) => x.textContent ?? '').join('\n') : (frag.textContent ?? '');
}

/** The nearest box that scrolls el's content: el itself, a parent with overflow auto or scroll, or the page (null). */
function scroller(el: HTMLElement): HTMLElement | null {
  for (let n: HTMLElement | null = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
    const o = getComputedStyle(n).overflowY;
    if ((o === 'auto' || o === 'scroll' || o === 'overlay') && n.scrollHeight > n.clientHeight) return n;
  }
  return null;
}

/** Scrolls the lines first…last into view with the least movement; when they are taller than the view, the first
 *  line goes to the top. Nothing moves when they are already in view. */
function showRange(first: HTMLElement, last: HTMLElement, pre: HTMLElement) {
  const box = scroller(pre);
  // Rects are in screen px; clientTop, clientHeight and scrollTop in CSS px (they differ under CSS zoom).
  const z = cssZoom(box ?? pre);
  const view = box
    ? (() => {
        const r = box.getBoundingClientRect();
        const top = r.top + box.clientTop * z;
        return { top, bottom: top + box.clientHeight * z };
      })()
    : { top: 0, bottom: window.innerHeight };
  const top = first.getBoundingClientRect().top;
  const bottom = last.getBoundingClientRect().bottom;
  let by = 0;
  if (bottom - top > view.bottom - view.top) by = top - view.top;
  else if (top < view.top) by = top - view.top;
  else if (bottom > view.bottom) by = bottom - view.bottom;
  by = Math.round(by / z);
  if (!by) return;
  if (box) box.scrollTop += by;
  else window.scrollBy(0, by);
}

/** Each line's words from `terms`: only in comments and strings, never where a name link or a path is. With 'first',
 *  each word once per file, at its first place. */
function matchTerms(
  toks: readonly (readonly (readonly [string, string])[])[],
  start: number,
  links: Map<number, Hit[]>,
  terms: readonly TermDef[] | undefined,
  mark: TermsMark,
): Map<number, TermHit[]> {
  const out = new Map<number, TermHit[]>();
  const re = termPattern(terms);
  if (!re || !terms) return out;
  const seen = new Set<string>();
  toks.forEach((line, i) => {
    const n = start + i;
    const taken = links.get(n) ?? [];
    let at = 0;
    for (const [cls, text] of line) {
      if (cls === 'is-comment' || cls === 'is-string') {
        const paths = [...text.matchAll(PATH_IN_CODE)].map((m) => ({ from: at + m.index, to: at + m.index + m[0].length }));
        const free = (from: number, to: number) => ![...taken, ...paths].some((h) => h.from < to && from < h.to);
        // Words that overlap a link or a path are skipped before they count as seen.
        const found = findTerms(text, terms, re, 'all', new Set())
          .map((w) => ({ ...w, from: w.from + at, to: w.to + at }))
          .filter((w) => free(w.from, w.to))
          .filter((w) => {
            if (mark === 'all') return true;
            const t = terms[w.i].term;
            if (seen.has(t)) return false;
            seen.add(t);
            return true;
          });
        if (found.length) out.set(n, [...(out.get(n) ?? []), ...found]);
      }
      at += text.length;
    }
  });
  return out;
}

/** What the keys do: a small panel opened from the keyboard button or with ?; nothing on screen until asked. */
function KeysPanel(p: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The button that opens it; without a header there is none, and it stands at the code's top right. */
  trigger?: React.ReactElement;
  keys: { k: string; label: string; what: string }[];
}) {
  const corner = React.useRef<HTMLSpanElement>(null);
  const panel = (
    <FloatingPanel
      open={p.open}
      onOpenChange={p.onOpenChange}
      trigger={p.trigger}
      anchor={p.trigger ? undefined : corner}
      side="bottom"
      align="end"
      className="ui-popover ui-cv-keys"
      aria-label={tr('鍵盤操作')}
    >
      <dl className="ui-cv-keylist">
        {p.keys.map((k) => (
          <div key={k.k}>
            <dt>
              <kbd>{k.label}</kbd>
            </dt>
            <dd>{k.what}</dd>
          </div>
        ))}
        <div>
          <dt>
            <kbd>?</kbd>
          </dt>
          <dd>{tr('顯示或關閉這份說明')}</dd>
        </div>
      </dl>
    </FloatingPanel>
  );
  return p.trigger ? (
    panel
  ) : (
    <>
      <span ref={corner} className="ui-cv-keyanchor" aria-hidden="true" />
      {panel}
    </>
  );
}

/** Source with line numbers and an optional target line: soft accent background, long lines wrap, light syntax colors. */
export function CodeView<L extends CodeLink = CodeLink>({
  code,
  start = 1,
  target,
  context = 2,
  file,
  fileHref,
  onFile,
  title,
  language,
  languageLabel,
  highlight = true,
  codeTheme,
  tokenizer = builtIn,
  refHref,
  onRef,
  links,
  onLink,
  preview,
  terms,
  termsMark = 'first',
  maxHeight,
  sections,
  copy,
  header = true,
  lineNumbers = true,
  onCopy,
  onCopyError,
  onLine,
  peek,
  className,
  ref,
}: CodeViewProps<L>) {
  const lines = React.useMemo(
    () =>
      String(code || '')
        .replace(/\n$/, '')
        .split('\n'),
    [code],
  );
  const lang = language || languageOf(file);
  const toks = React.useMemo(() => (highlight ? tokenizer(lines, lang) : lines.map((l) => [['', l] as const])), [lines, lang, highlight, tokenizer]);
  const hits = React.useMemo(() => matchLinks(lines, start, links), [lines, start, links]);
  const termHits = React.useMemo(() => matchTerms(toks, start, hits, terms, termsMark), [toks, start, hits, terms, termsMark]);
  const nav = hits.size > 0 || termHits.size > 0;
  const [armed, setArmed] = React.useState(false);
  const inside = React.useRef(false);
  // Ctrl or ⌘ held while the pointer is over the code: the names turn into clickable links (A2).
  React.useEffect(() => {
    if (!nav) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Control' || e.key === 'Meta') setArmed(e.type === 'keydown' && inside.current);
    };
    const off = () => setArmed(false);
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', key);
    window.addEventListener('blur', off);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('keyup', key);
      window.removeEventListener('blur', off);
    };
  }, [nav]);
  const [pv, setPv] = React.useState<{ i: number; el: HTMLElement } | null>(null);
  const pvId = React.useId();
  const showTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const hideTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(
    () => () => {
      clearTimeout(showTimer.current);
      clearTimeout(hideTimer.current);
    },
    [],
  );
  const pvSoon = (el: HTMLElement) => {
    if (!preview) return;
    clearTimeout(hideTimer.current);
    clearTimeout(showTimer.current);
    if (pv?.el === el) return;
    showTimer.current = setTimeout(() => setPv({ i: Number(el.dataset.link), el }), 500);
  };
  const pvLater = () => {
    clearTimeout(showTimer.current);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setPv(null), 200);
  };
  const pvKeep = () => clearTimeout(hideTimer.current);
  const linkEl = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>('.ui-cv-name') : null);
  const open = (el: HTMLElement, e: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>) => {
    const link = links?.[Number(el.dataset.link)];
    if (!link) return;
    clearTimeout(showTimer.current);
    setPv(null);
    if (onLink) onLink(link, e);
    else if (link.href) window.location.assign(link.href);
  };
  const onLinkClick = (e: React.MouseEvent<HTMLPreElement>) => {
    const el = linkEl(e.target);
    if (!el) return;
    const href = links?.[Number(el.dataset.link)]?.href;
    if (e.shiftKey && href) return; // the browser opens it in a new window
    e.preventDefault();
    const type = (e.nativeEvent as PointerEvent).pointerType;
    // Enter (detail 0), a tap, or Ctrl / ⌘ + click opens; a plain click only selects text.
    if (e.detail === 0 || type === 'touch' || type === 'pen' || e.ctrlKey || e.metaKey) open(el, e);
  };
  const [ta, tb] = target == null ? [null, null] : Array.isArray(target) ? target : [target, target];
  const narrow = useNarrow();
  const [all, setAll] = React.useState(false);
  const [shownFor, setShownFor] = React.useState({ code, ta, tb });
  if (shownFor.code !== code || shownFor.ta !== ta || shownFor.tb !== tb) {
    setShownFor({ code, ta, tb });
    setAll(false);
  }
  const canWindow = ta != null && tb != null && lines.length > tb - ta + 1 + context * 2;
  const windowed = narrow && canWindow && !all;
  const from = windowed ? Math.max(0, ta - start - context) : 0;
  const to = windowed ? Math.min(lines.length, tb - start + context + 1) : lines.length;
  const body = React.useRef<HTMLPreElement>(null);
  React.useImperativeHandle(ref, () => ({
    focusTarget: () => {
      if (selectedIn(body.current)) return;
      body.current?.querySelector<HTMLElement>('.is-target')?.focus();
    },
  }));
  React.useEffect(() => {
    const b = body.current;
    const el = b?.querySelector<HTMLElement>('.is-target');
    // Text the reader selected stays where it is: no scrolling under it.
    if (b && el && b.scrollHeight > b.clientHeight && !selectedIn(b))
      b.scrollTop += (el.getBoundingClientRect().top - b.getBoundingClientRect().top) / cssZoom(b) - b.clientHeight / 2 + el.offsetHeight / 2;
  }, [ta, code]);
  const [pFrom, pTo] = peek == null ? [NaN, NaN] : typeof peek === 'number' ? [peek, peek] : [Math.min(peek.from, peek.to), Math.max(peek.from, peek.to)];
  React.useEffect(() => {
    if (Number.isNaN(pFrom)) return;
    const pre = body.current;
    if (!pre) return;
    // The lines on the page in the range (on phones only the rows around the target are drawn).
    const rows = [...pre.querySelectorAll<HTMLElement>('[data-n]')].filter((el) => {
      const n = Number(el.dataset.n);
      return n >= pFrom && n <= pTo;
    });
    if (rows.length) showRange(rows[0], rows[rows.length - 1], pre);
  }, [pFrom, pTo]);
  const digits = String(start + lines.length - 1).length;
  const prose = (cls: string, text: string, inLink: boolean) =>
    !inLink && (refHref || onRef) && (cls === 'is-comment' || cls === 'is-string') ? withPaths(text, refHref, onRef, nav ? -1 : undefined) : breakable(text);
  // at: where the piece starts in its line; the words of `terms` inside it become inline Terms.
  const piece = (cls: string, text: string, key: string, inLink: boolean, at = 0, words?: TermHit[]) => {
    const mine = !inLink && terms && words ? words.filter((w) => w.from >= at && w.to <= at + text.length) : [];
    let k = 0;
    const kids =
      mine.length && terms
        ? withTerms(
            text,
            mine.map((w) => ({ ...w, from: w.from - at, to: w.to - at })),
            terms,
            () => key + 't' + k++,
            (t) => prose(cls, t, false),
            { className: 'ui-cv-term', tabIndex: -1, openOnFocus: false },
          )
        : prose(cls, text, inLink);
    return cls ? (
      <span key={key} className={cls}>
        {kids}
      </span>
    ) : (
      <React.Fragment key={key}>{kids}</React.Fragment>
    );
  };
  const nameLink = (hit: Hit, kids: React.ReactNode[]) => {
    const link = links?.[hit.i];
    if (!link) return null;
    return (
      <a
        key={'n' + hit.i}
        className="ui-cv-name"
        href={link.href}
        role={link.href ? undefined : 'link'}
        tabIndex={-1}
        draggable={false}
        data-link={hit.i}
        aria-label={link.label}
        aria-describedby={pv?.i === hit.i ? pvId : undefined}
        title={preview ? undefined : link.label}
      >
        {kids}
      </a>
    );
  };
  // A line's tokens, cut where links start and end; the pieces inside a link go into its <a>.
  const lineContent = (line: readonly (readonly [string, string])[], lineHits: Hit[] | undefined, words: TermHit[] | undefined) => {
    if (!lineHits) {
      let at = 0;
      return line.map(([cls, text], j) => {
        const el = piece(cls, text, String(j), false, at, words);
        at += text.length;
        return el;
      });
    }
    const out: React.ReactNode[] = [];
    let group: React.ReactNode[] = [];
    let open: Hit | null = null;
    const flush = () => {
      if (open) out.push(nameLink(open, group));
      open = null;
      group = [];
    };
    let pos = 0;
    let h = 0;
    line.forEach(([cls, text], j) => {
      let k = 0;
      while (k < text.length) {
        const at = pos + k;
        while (h < lineHits.length && lineHits[h].to <= at) h++;
        const next = lineHits[h];
        const hit = next && next.from <= at ? next : null;
        const end = Math.min(pos + text.length, hit ? hit.to : next ? next.from : Infinity);
        const key = j + '.' + k;
        if (hit) {
          if (open !== hit) {
            flush();
            open = hit;
          }
          group.push(piece(cls, text.slice(k, end - pos), key, true));
        } else {
          flush();
          out.push(piece(cls, text.slice(k, end - pos), key, false, at, words));
        }
        k = end - pos;
      }
      pos += text.length;
    });
    flush();
    return out;
  };
  const rows: React.ReactNode[] = [];
  for (let i = from; i < to; i++) {
    const n = start + i;
    const on = ta != null && tb != null && n >= ta && n <= tb;
    rows.push(
      // One list item per line, so a screen reader moves line by line; 「第 62 行」 is said, not shown or copied.
      <div
        key={i}
        role="listitem"
        className={cx('ui-cv-line', on && 'is-target', n >= pFrom && n <= pTo && 'is-peek')}
        data-n={n}
        aria-current={on && n === ta ? 'location' : undefined}
        tabIndex={on && n === ta ? -1 : undefined}
      >
        {lineNumbers ? (
          // VA: 12 px before the number, 16 px between it and the code.
          <span className="ui-cv-num" style={{ width: `calc(${digits}ch + 28px)` }} aria-hidden="true">
            {n}
          </span>
        ) : null}
        <span className="ui-cv-text">
          <span className="ui-visually-hidden ui-cv-sr">{tr('第 {n} 行', { n }) + indentText(lines[i]) + tr('：')}</span>
          {lineContent(toks[i], hits.get(n), termHits.get(n))}
        </span>
      </div>,
    );
  }
  // CA: Home, End, PageUp, PageDown move the focus by line inside the code; CB: [ and ] by section. The focused line
  // is read out (第 62 行 and its text); a section adds its name.
  const keys = [
    ...(nav
      ? [
          { k: 'ArrowUp ArrowDown', label: tr('上下方向鍵'), what: tr('上一行或下一行') },
          {
            k: 'ArrowLeft ArrowRight',
            label: tr('左右方向鍵'),
            what: tr(!termHits.size ? '上一個或下一個連結' : hits.size ? '上一個或下一個連結或名詞' : '上一個或下一個名詞'),
          },
          { k: 'Enter', label: 'Enter', what: tr('開啟') },
          { k: 'Escape', label: 'Esc', what: tr('回到這一行') },
        ]
      : []),
    { k: 'Home', label: 'Home', what: tr('第一行') },
    { k: 'End', label: 'End', what: tr('最後一行') },
    { k: 'PageUp', label: 'PgUp', what: tr('上 20 行') },
    { k: 'PageDown', label: 'PgDn', what: tr('下 20 行') },
    ...(sections?.length
      ? [
          { k: '[', label: '[', what: tr('上一段') },
          { k: ']', label: ']', what: tr('下一段') },
        ]
      : []),
  ];
  const onMove = (e: React.KeyboardEvent<HTMLPreElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    // ? shows what the keys do; nothing about them is on screen until asked.
    if (e.key === '?') {
      e.preventDefault();
      byKey.current = true;
      setKeysOpen((o) => !o);
      return;
    }
    const pre = e.currentTarget;
    const items = [...pre.querySelectorAll<HTMLElement>('[role="listitem"]')];
    if (!items.length) return;
    const nOf = (el: HTMLElement) => Number(el.dataset.n);
    const act = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const curLine = act && act !== pre ? act.closest<HTMLElement>('[role="listitem"]') : null;
    const at = curLine ? items.indexOf(curLine) : -1;
    const now = at < 0 ? -1 : at;
    const focusLine = (el: HTMLElement | undefined) => {
      if (!el) return;
      el.tabIndex = -1;
      el.focus();
      onLine?.(nOf(el), 'key');
    };
    if (onLine && !nav && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      if (now < 0) focusLine(items.find((el) => el.classList.contains('is-target')) ?? items[0]);
      else focusLine(items[Math.max(0, Math.min(items.length - 1, now + (e.key === 'ArrowDown' ? 1 : -1)))]);
      return;
    }
    if (nav) {
      const stops = [...pre.querySelectorAll<HTMLElement>('.ui-cv-name, .ui-cv-ref, .ui-cv-term')];
      const onStop = act ? stops.indexOf(act) : -1;
      if (e.key === 'Escape') {
        // An open explanation closes by itself; focus stays on the word.
        if (act?.classList.contains('ui-cv-term') && act.getAttribute('aria-expanded') === 'true') return;
        if (pv) setPv(null);
        else if (onStop >= 0) focusLine(curLine ?? undefined);
        else if (curLine) pre.focus();
        else return;
        e.preventDefault();
        return;
      }
      if (e.key === 'Enter' && act && onStop >= 0 && act.classList.contains('ui-cv-name') && !act.hasAttribute('href')) {
        e.preventDefault();
        open(act, e);
        return;
      }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (now < 0) focusLine(items.find((el) => el.classList.contains('is-target')) ?? items[0]);
        else focusLine(items[Math.max(0, Math.min(items.length - 1, now + (e.key === 'ArrowDown' ? 1 : -1)))]);
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const fwd = e.key === 'ArrowRight';
        let to: HTMLElement | undefined;
        if (onStop >= 0) to = stops[onStop + (fwd ? 1 : -1)];
        else {
          const n = curLine ? nOf(curLine) : (ta ?? nOf(items[0]));
          const lineOf = (el: HTMLElement) => Number(el.closest<HTMLElement>('[role="listitem"]')?.dataset.n);
          to = fwd ? stops.find((el) => lineOf(el) >= n) : stops.filter((el) => lineOf(el) <= n).pop();
        }
        to?.focus();
        return;
      }
    }
    let to = -1;
    let said = '';
    if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = items.length - 1;
    else if (e.key === 'PageDown') to = Math.min(items.length - 1, Math.max(0, now) + 20);
    else if (e.key === 'PageUp') to = Math.max(0, now - 20);
    else if ((e.key === '[' || e.key === ']') && sections?.length) {
      const cur = now < 0 ? (e.key === ']' ? -Infinity : Infinity) : nOf(items[now]);
      const sorted = [...sections].sort((a, b) => a.line - b.line);
      const s = e.key === ']' ? sorted.find((x) => x.line > cur) : [...sorted].reverse().find((x) => x.line < cur);
      if (s) {
        to = items.findIndex((el) => nOf(el) >= s.line);
        said = s.label;
      }
    } else return;
    e.preventDefault();
    const el = items[to];
    if (!el) return;
    el.tabIndex = -1;
    el.focus();
    onLine?.(nOf(el), 'key');
    if (said) announce(tr('{name}，第 {n} 行', { name: said, n: nOf(el) }));
  };
  // A click on a line (not a drag that selected text, not a link, a path or a word that opens something).
  const onLineClick = (e: React.MouseEvent<HTMLPreElement>) => {
    if (!onLine) return;
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    const type = (e.nativeEvent as PointerEvent).pointerType;
    // A name opened (Ctrl / ⌘ + click, a tap, Enter) or a path or word pressed is not a move; a plain click on a name is.
    if (t.closest('.ui-cv-name') && (e.detail === 0 || type === 'touch' || type === 'pen' || e.ctrlKey || e.metaKey)) return;
    if (t.closest('a:not(.ui-cv-name), button:not(.ui-cv-name)')) return;
    if (selectedIn(e.currentTarget)) return;
    const row = t.closest<HTMLElement>('[role="listitem"]');
    if (row) onLine(Number(row.dataset.n), 'click');
  };
  // Copying lines gives the code only: no line numbers, no text for screen readers, wrapped lines joined.
  const onCopyText = (e: React.ClipboardEvent<HTMLPreElement>) => {
    const text = selectedCode(e.currentTarget);
    if (text == null) return;
    e.preventDefault();
    e.clipboardData.setData('text/plain', text);
  };
  const [copied, copyNow] = useCopied();
  const [keysOpen, setKeysOpen] = React.useState(false);
  // Opened with ? from the code: closing puts focus back in the code.
  const byKey = React.useRef(false);
  const doCopy = () =>
    copyNow(
      code,
      () => onCopy?.(code),
      () => onCopyError?.(),
    );
  const langText =
    languageLabel !== false && lang !== 'plain' ? (
      // Plain text, not a control: the screen reader hears 「程式語言：C 語言」.
      <span className="ui-cv-lang">
        <span className="ui-visually-hidden">{tr('程式語言') + tr('：')}</span>
        {tr(languageLabel || LANGUAGE_NAMES[lang] || lang)}
      </span>
    ) : null;
  const copyBtn = copy ? (
    <IconButton
      className={cx('ui-cv-copy', copied && 'is-copied')}
      variant={header === 'float' ? 'quiet' : undefined}
      label={copied ? tr('已複製') : tr('複製程式碼')}
      icon={copied ? CHECK : 'copy'}
      onClick={doCopy}
    />
  ) : null;
  const onKeysChange = (o: boolean) => {
    setKeysOpen(o);
    if (!o && byKey.current) {
      byKey.current = false;
      requestAnimationFrame(() => body.current?.focus());
    }
  };
  const keysPanel = (trigger?: React.ReactElement) => <KeysPanel open={keysOpen} onOpenChange={onKeysChange} trigger={trigger} keys={keys} />;
  const keysBtn = keysPanel(<IconButton variant="quiet" icon="keyboard" label={tr('鍵盤操作')} onClick={() => (byKey.current = false)} />);
  const head =
    header === 'float' ? (
      <div className="ui-cv-tools">
        {langText}
        {copyBtn}
        {keysBtn}
      </div>
    ) : header === false ? (
      // No header: ? still opens the list, placed at the code's top right.
      keysPanel()
    ) : file || title || copy ? (
      <div className="ui-cv-head">
        {file ? (
          fileHref || onFile ? (
            <InlineCode href={fileHref} onClick={onFile} className="ui-cv-file">
              {file}
            </InlineCode>
          ) : (
            <span className="ui-cv-file">{file}</span>
          )
        ) : title ? (
          <span className="ui-cv-title">{title}</span>
        ) : null}
        {langText}
        {copyBtn}
        {keysBtn}
      </div>
    ) : (
      keysPanel()
    );
  return (
    <div
      className={cx('ui-cv ui-code-ground', !lineNumbers && 'no-nums', header === 'float' && 'is-float', className)}
      data-code-theme={codeTheme}
      // A region (a landmark) only when it has a name of its own; a nameless block (a fence in Markdown) is a group named by
      // its language, so a document with many code blocks does not get many 「原始碼」 landmarks.
      role={file || title ? 'region' : 'group'}
      aria-label={
        file || title || (lang !== 'plain' ? tr('{lang} 程式碼', { lang: tr((languageLabel || undefined) ?? LANGUAGE_NAMES[lang] ?? lang) }) : tr('原始碼'))
      }
    >
      {head}
      <pre
        ref={body}
        style={maxHeight ? { maxHeight } : undefined}
        tabIndex={0}
        aria-label={tr('程式碼')}
        aria-keyshortcuts={[...keys.map((k) => k.k), '?'].join(' ')}
        onKeyDown={onMove}
        onCopy={onCopyText}
        onClick={nav ? undefined : onLineClick}
        {...(nav
          ? {
              onClick: (e: React.MouseEvent<HTMLPreElement>) => {
                onLinkClick(e);
                onLineClick(e);
              },
              onPointerEnter: () => (inside.current = true),
              onPointerLeave: () => {
                inside.current = false;
                setArmed(false);
              },
              onPointerMove: (e: React.PointerEvent) => {
                const held = e.ctrlKey || e.metaKey;
                if (held !== armed) setArmed(held);
              },
              onPointerOver: (e: React.PointerEvent) => {
                const el = linkEl(e.target);
                if (el && e.pointerType === 'mouse') pvSoon(el);
              },
              onPointerOut: (e: React.PointerEvent) => {
                const el = linkEl(e.target);
                if (el && !el.contains(e.relatedTarget as Node | null)) pvLater();
              },
              onFocus: (e: React.FocusEvent) => {
                const el = linkEl(e.target);
                if (el && el.matches(':focus-visible')) pvSoon(el);
              },
              onBlur: (e: React.FocusEvent) => {
                if (linkEl(e.target)) pvLater();
              },
            }
          : null)}
        className={cx('ui-cv-body', armed && 'is-armed')}
      >
        <code role="list">{rows}</code>
      </pre>
      {preview && pv && links?.[pv.i] ? (
        <PreviewCard.Root open onOpenChange={(o) => (o ? undefined : setPv(null))}>
          <PreviewCard.Portal>
            <PreviewCard.Positioner anchor={pv.el} side="bottom" align="start" sideOffset={6} className="ui-float is-panel" positionMethod="fixed">
              <PreviewCard.Popup id={pvId} className="ui-popover ui-cv-preview" onPointerEnter={pvKeep} onPointerLeave={pvLater}>
                {preview(links[pv.i])}
              </PreviewCard.Popup>
            </PreviewCard.Positioner>
          </PreviewCard.Portal>
        </PreviewCard.Root>
      ) : null}
      {narrow && canWindow ? (
        <button type="button" className="ui-link-btn ui-cv-more" onClick={() => setAll(!all)}>
          <span>{all ? tr('只顯示第 {n} 行前後', { n: ta }) : monoNums(tr('顯示全部 {n} 行', { n: '\u0001' }), [lines.length])}</span>
        </button>
      ) : null}
    </div>
  );
}

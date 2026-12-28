import * as React from 'react';

/** A value (a row or node id, a file path) as part of an element id: no spaces, so aria-owns, aria-controls and
 *  aria-labelledby, which split their value at spaces, still find it. */
export const idPart = (s: string): string => encodeURIComponent(s);

/** Joins the truthy class names. */
export function cx(...names: unknown[]): string {
  return names.filter(Boolean).join(' ');
}

// Text that is only seen: drawn by CSS (::before), so it is neither in the page's text (copy, innerText, text-reading
// tools) nor read aloud. The readable version goes beside it, visually hidden. Numbers keep Geist Mono.
export function seenOnly(text: string, nums: string[]): React.ReactNode[] {
  return splitMarks(text).map(([t, k], i) => <span key={i} className={cx('ui-seen', k >= 0 && 'ui-num')} data-text={k >= 0 ? nums[k] : t} />);
}

// A translated sentence cut at its number marks (\u0001, \u0002, \u0003): [text, -1] or [mark, its index].
function splitMarks(text: string): [string, number][] {
  return (
    text
      // eslint-disable-next-line no-control-regex -- the marks are control characters on purpose
      .split(/(\u0001|\u0002|\u0003)/)
      .filter(Boolean)
      .map((t) => [t, ['\u0001', '\u0002', '\u0003'].indexOf(t)])
  );
}

// Puts the numbers of a translated sentence in Geist Mono and leaves the words in the text font.
// The sentence marks each number with \u0001, \u0002 or \u0003 in the order of nums.
export function monoNums(text: string, nums: React.ReactNode[]): React.ReactNode[] {
  return splitMarks(text).map(([t, k], i) =>
    k >= 0 ? (
      <span key={i} className="ui-num">
        {nums[k]}
      </span>
    ) : (
      t
    ),
  );
}

/** localStorage get (no value) or set; null when storage is blocked. */
export function store(key: string, value?: string): string | null {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, value);
  } catch {
    /* storage blocked (private mode, sandboxed frame) */
  }
  return null;
}

/** The CSS zoom in effect on an element (ConsoleLayout zooms large screens up to 1.5×): 1 where there is none or the
 *  browser cannot tell. getBoundingClientRect() and pointer positions are in screen px; divide a length taken from them
 *  by this to get the CSS px that widths, positions and scrollTop inside the element use. */
export function cssZoom(el: Element | null | undefined): number {
  const z = (el as (Element & { currentCSSZoom?: number }) | null | undefined)?.currentCSSZoom;
  return typeof z === 'number' && z > 0 ? z : 1;
}

export function reduced(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { userAgentData?: { platform?: string } }) : undefined;
export const IS_MAC = /mac|iphone|ipad/i.test(nav?.userAgentData?.platform || nav?.platform || nav?.userAgent || '');
/** A touch screen as the main input (phones, tablets): no keyboard to press a shortcut with, no hover. Phones and
 *  tablets report (pointer: coarse); (hover: none) alone is not used, since Chromium keeps it after touch emulation is
 *  turned off and a mouse would then lose its Tooltips. */
export const TOUCH_ONLY = '(pointer: coarse)';
export const SHORTCUT = IS_MAC ? 'Cmd K' : 'Ctrl K';

/** Matches a media query and follows changes. false on the server and in the first browser render while hydrating,
 *  so the markup matches; then the real match. */
export function useMedia(query: string): boolean {
  const sub = React.useCallback(
    (f: () => void) => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
      const m = window.matchMedia(query);
      m.addEventListener('change', f);
      return () => m.removeEventListener('change', f);
    },
    [query],
  );
  const get = React.useCallback(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches, [query]);
  return React.useSyncExternalStore(sub, get, serverFalse);
}
const serverFalse = () => false;

/** A ResizeObserver, or null where there is none (jsdom, old browsers): the first measure then stays. */
export function resizeObserver(cb: ResizeObserverCallback): ResizeObserver | null {
  return typeof ResizeObserver === 'function' ? new ResizeObserver(cb) : null;
}

/** Calls measure now and whenever el (or one of also) changes size; returns the cleanup, so a layout effect can return
 *  it. Not while el has no width: a closed tab or panel (display: none) is not a narrow screen, so what was measured
 *  last stays and nothing flashes when it shows again. */
export function watchSize(el: HTMLElement, measure: () => void, also: Iterable<Element> = []): () => void {
  const read = () => {
    if (el.clientWidth > 0) measure();
  };
  read();
  const ro = resizeObserver(read);
  ro?.observe(el);
  for (const e of also) ro?.observe(e);
  return () => ro?.disconnect();
}

/** The width (px) of an element that is always rendered, kept while it is hidden; 0 until it is first measured. */
export function useWidth(ref: React.RefObject<HTMLElement | null>): number {
  const [width, setWidth] = React.useState(0);
  React.useLayoutEffect(() => (ref.current ? watchSize(ref.current, () => setWidth(ref.current?.clientWidth ?? 0)) : undefined), [ref]);
  return width;
}

// Web fonts that finished loading since this module ran: text measured on a canvas before then used the fallback font.
let fontLoads = 0;
const fontListeners = new Set<() => void>();
if (typeof document !== 'undefined' && typeof document.fonts?.addEventListener === 'function') {
  document.fonts.addEventListener('loadingdone', () => {
    fontLoads++;
    for (const f of fontListeners) f();
  });
}
const subFonts = (f: () => void) => {
  fontListeners.add(f);
  return () => fontListeners.delete(f);
};
const getFonts = () => fontLoads;
const serverZero = () => 0;

/** A number that goes up each time web fonts finish loading (document.fonts `loadingdone`). Layout worked out from text
 *  measured on a canvas depends on it, so it is worked out again with the loaded fonts instead of keeping the fallback
 *  font's widths. 0 on the server and while hydrating. */
export function useFontLoads(): number {
  return React.useSyncExternalStore(subFonts, getFonts, serverZero);
}

/** Whether text is cut off with 「…」 (its box needs overflow: hidden). `text`: what it says now. `lines`: it wraps and
 *  is cut after some lines (line-clamp), so its height tells, not its width. */
export function useCut(ref: React.RefObject<HTMLElement | null>, text: string | undefined, lines = false): boolean {
  const [cut, setCut] = React.useState(false);
  const fonts = useFontLoads();
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return setCut(false);
    return watchSize(el, () => setCut(lines ? el.scrollHeight > el.clientHeight + 1 : el.scrollWidth > el.clientWidth));
  }, [ref, text, fonts, lines]);
  return cut;
}

/** True under 600 px, the same width where cards stack. */
export function useNarrow(): boolean {
  return useMedia('(max-width: 599px)');
}

export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try {
      return await navigator.clipboard.writeText(text);
    } catch {
      /* fall back below (insecure context, denied permission) */
    }
  }
  const t = document.createElement('textarea');
  t.value = text;
  t.setAttribute('readonly', '');
  t.style.position = 'fixed';
  t.style.opacity = '0';
  document.body.appendChild(t);
  t.select();
  try {
    if (!document.execCommand('copy')) throw new Error('copy failed');
  } finally {
    document.body.removeChild(t);
  }
}

/** Text with every number in Geist Mono and the words in the text font, for labels that mix both (「第 1 週」). */
export function digits(text: string, numbers = /(\d[\d,.:/]*)/): React.ReactNode[] {
  return text.split(numbers).map((t, i) =>
    i % 2 ? (
      <span key={i} className="ui-num">
        {t}
      </span>
    ) : (
      t
    ),
  );
}

/** Alt, Meta or Ctrl held: the key belongs to the browser or the system (Alt+← goes back a page), not to the widget. */
export const browserKey = (e: { altKey: boolean; metaKey: boolean; ctrlKey: boolean }): boolean => e.altKey || e.metaKey || e.ctrlKey;

/** The words in a React node, as a screen reader would read them: strings and numbers, through elements' children. */
export function nodeText(node: React.ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join('');
  if (React.isValidElement(node)) {
    const props = node.props as { 'aria-label'?: string; label?: unknown; children?: React.ReactNode };
    if (typeof props['aria-label'] === 'string') return props['aria-label'];
    return nodeText(props.children) || (typeof props.label === 'string' ? props.label : '');
  }
  return '';
}

/** A number and its unit never break apart: the space between them becomes a no-break space (U+00A0), so
 *  「100 MB」「29 °C」「3 筆」 do not wrap as 「100 / MB」 on a phone, nor a currency before the number (「NT$ 1,280」).
 *  Leaves every other space alone. */
export function keepUnits(text: string): string {
  return text
    .replace(/(\d) (?=°|%|‰|[A-Za-zµΩ]{1,4}(?![A-Za-z])|[\u3400-\u9fff])/g, '$1\u00a0')
    .replace(/((?:^|[^\w$])(?:[A-Z]{2}\$|[$€£¥₩])) (?=[-−]?\d)/g, '$1\u00a0');
}

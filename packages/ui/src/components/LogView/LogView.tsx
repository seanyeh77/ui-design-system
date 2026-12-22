import * as React from 'react';
import { announce } from '../../announce';
import { tr } from '../../i18n';
import { cx, resizeObserver } from '../../internal/util';
import { useCopied } from '../../internal/useCopied';
import { CHECK } from '../../icons/Icon';
import { Button } from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import { includeIcons } from '../../icons/store';
import phCopy from '../../icons/ph/copy';
import phDownloadSimple from '../../icons/ph/download-simple';
import phArrowDown from '../../icons/ph/arrow-down';

includeIcons(phCopy, phDownloadSimple, phArrowDown);

/** One line of program output. */
export interface LogLine {
  /** The line as the program wrote it, without the newline. ANSI escape sequences (colors, cursor codes) are removed
   *  before it is shown, copied or downloaded; it is never read as Markdown or HTML. */
  text: string;
  /** When the line arrived, in ms since the run started: shown as mm:ss (h:mm:ss from one hour) in the left column. */
  at?: number;
  /** Which stream wrote it; stderr lines are error lines by default. */
  stream?: 'stdout' | 'stderr';
}

export interface LogViewProps {
  /** Every line so far. Append by passing a new array (`[...lines, next]`); the view keeps up with the end. */
  lines: readonly LogLine[];
  /** Accessible name of the log, e.g. 「run_small 的輸出」. */
  label: string;
  /** Text at the left of the header bar, like CodeView's title. Default: none (the header still holds the copy and
   *  download icons). */
  title?: React.ReactNode;
  /** Height of the scrolling area in px, not counting the header bar. Default 320. */
  height?: number;
  /** Name of the downloaded file. Default 'log.txt'. */
  fileName?: string;
  /** Marks error lines (red ground and text). Gets the line and its text without ANSI codes. Default: stream is
   *  stderr, or the text starts with ERROR, ERR, FAIL, FAILED, FAILURE or Traceback (any case). */
  error?: (line: LogLine, text: string) => boolean;
  /** The column left of each line: 'time' the elapsed time (mm:ss), 'line' the line number, false none. Default:
   *  'time' when some line has `at`, else 'line'. */
  gutter?: 'time' | 'line' | false;
  /** Wraps long lines onto more rows instead of scrolling sideways, for a narrow place such as a Drawer; the time or
   *  line number stays on the first row of its line. Default false: one row per line, long lines scroll sideways. */
  wrap?: boolean;
  /** Shown while there are no lines. Default 「還沒有輸出」. */
  emptyText?: string;
  /** Class on the outer element. */
  className?: string;
}

/** Height of one line in px: the rows are virtualized, so every line is one row of this height (no wrapping). Same as
 *  the line-height in LogView.css. */
export const LOG_ROW = 20;
/** Space above the first line and below the last, in px. */
const PAD = 6;
const OVERSCAN = 12;
const ANNOUNCE_EVERY = 2000;

/* ANSI escapes: CSI (colors, cursor moves: ESC [ ... final), OSC (titles, links: ESC ] ... BEL or ESC \), and the
   two-character ones (ESC 7, ESC c). Other control characters except tab go too. */
// eslint-disable-next-line no-control-regex -- matching the escape character is the point
const ANSI = /\u001b\[[0-?]*[ -/]*[@-~]|\u001b\][^\u0007\u001b]*(?:\u0007|\u001b\\)?|\u001b[@-Z\\-_]|\u009b[0-?]*[ -/]*[@-~]/g;
// eslint-disable-next-line no-control-regex -- the same
const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f]/g;

/** The text of a program's output line as a reader sees it: ANSI escape sequences and other control characters
 *  removed; after a carriage return (a progress bar redrawn in place) only what was written last. */
export function stripAnsi(text: string): string {
  let t = text.replace(ANSI, '');
  if (t.includes('\r')) {
    const parts = t.split('\r').filter((p) => p !== '');
    t = parts.length ? parts[parts.length - 1] : '';
  }
  return t.replace(CONTROL, '');
}

const plainCache = new WeakMap<LogLine, string>();
function plain(line: LogLine): string {
  let t = plainCache.get(line);
  if (t === undefined) {
    t = stripAnsi(line.text);
    plainCache.set(line, t);
  }
  return t;
}

const ERROR_START = /^\s*(?:error|err|fail(?:ed|ure)?|traceback)\b/i;
function defaultError(line: LogLine, text: string): boolean {
  return line.stream === 'stderr' || ERROR_START.test(text);
}

/** Elapsed time for the left column: 00:12, 12:34, 1:02:03. */
export function formatElapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const two = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${two(m)}:${two(s % 60)}` : `${two(m)}:${two(s % 60)}`;
}

/** Width of a text in character cells: wide (CJK, full-width) characters take two, a tab four. */
function cells(text: string): number {
  let n = 0;
  for (const ch of text) {
    const c = ch.codePointAt(0) ?? 0;
    n +=
      ch === '\t'
        ? 4
        : c >= 0x1100 &&
            (c <= 0x115f ||
              (c >= 0x2e80 && c <= 0xa4cf) ||
              (c >= 0xac00 && c <= 0xd7a3) ||
              (c >= 0xf900 && c <= 0xfaff) ||
              (c >= 0xfe30 && c <= 0xfe4f) ||
              (c >= 0xff00 && c <= 0xff60) ||
              (c >= 0xffe0 && c <= 0xffe6) ||
              c >= 0x20000)
          ? 2
          : 1;
  }
  return n;
}

interface Summary {
  lines: readonly LogLine[];
  /** Widest line, in character cells. */
  width: number;
  /** Some line has a time. */
  timed: boolean;
  /** Some time is an hour or more (the column is wider). */
  hours: boolean;
}
const EMPTY: Summary = { lines: [], width: 0, timed: false, hours: false };

/** Widest line and the time column's width, worked out only for the lines appended since the last render. */
function summarize(prev: Summary, lines: readonly LogLine[]): Summary {
  if (prev.lines === lines) return prev;
  const n = prev.lines.length;
  const appended = lines.length >= n && (n === 0 || lines[n - 1] === prev.lines[n - 1]);
  let { width, timed, hours } = appended ? prev : EMPTY;
  for (let i = appended ? n : 0; i < lines.length; i++) {
    const l = lines[i];
    const w = cells(plain(l));
    if (w > width) width = w;
    if (l.at !== undefined) {
      timed = true;
      if (l.at >= 3_600_000) hours = true;
    }
  }
  return { lines, width, timed, hours };
}

/** Live program output, such as a build or a grading run: a dark terminal that follows the end as lines arrive,
 *  with the elapsed time per line, error lines in red, Copy and Download. Plain text only; virtualized, so 100 000
 *  lines stay fast. */
export function LogView({
  lines,
  label,
  title,
  height = 320,
  fileName = 'log.txt',
  error = defaultError,
  gutter,
  wrap = false,
  emptyText,
  className,
}: LogViewProps) {
  const bodyRef = React.useRef<HTMLDivElement>(null);
  // Worked out again only when lines changes, from the last summary (state adjusted while rendering).
  const [stored, setStored] = React.useState<Summary>(EMPTY);
  let summary = stored;
  if (stored.lines !== lines) {
    summary = summarize(stored, lines);
    setStored(summary);
  }

  const [following, setFollowing] = React.useState(true);
  const followingRef = React.useRef(true);
  const [scrollTop, setScrollTop] = React.useState(0);
  const [viewport, setViewport] = React.useState(height);
  const [copied, copy] = useCopied();

  const n = lines.length;
  // wrap: rows of different heights. Each row's height is measured once drawn (until then one row per LOG_ROW); the
  // measures are dropped when the log's width changes. offsets[i] is where line i starts.
  const [sized, setSized] = React.useState<{ w: number; h: ReadonlyMap<number, number> }>({ w: 0, h: new Map() });
  React.useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!wrap || !el) return;
    // Width 0 is hidden (a closed tab or panel): the measured rows stay.
    const measure = () => {
      if (el.clientWidth > 0) setSized((s) => (s.w === el.clientWidth ? s : { w: el.clientWidth, h: new Map() }));
    };
    measure();
    const ro = resizeObserver(measure);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [wrap]);
  const offsets = React.useMemo(() => {
    if (!wrap) return null;
    const o = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) o[i + 1] = o[i] + (sized.h.get(i) ?? LOG_ROW);
    return o;
  }, [wrap, n, sized]);
  const total = (offsets ? offsets[n] : n * LOG_ROW) + 2 * PAD;

  const follow = React.useCallback((on: boolean) => {
    followingRef.current = on;
    setFollowing(on);
  }, []);

  // Keep the end in view while following; measure the visible height (a horizontal scroll bar takes some).
  React.useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    if (el.clientHeight > 0 && el.clientHeight !== viewport) setViewport(el.clientHeight);
    if (followingRef.current) {
      el.scrollTop = el.scrollHeight;
      setScrollTop(el.scrollTop);
    }
  }, [n, viewport, sized]);

  // Cleared (a new run): follow the end again.
  React.useEffect(() => {
    if (n === 0 && !followingRef.current) follow(true);
  }, [n, follow]);

  const onScroll = () => {
    const el = bodyRef.current;
    if (!el) return;
    setScrollTop(el.scrollTop);
    const atEnd = el.scrollHeight - el.scrollTop - el.clientHeight <= 4;
    if (atEnd !== followingRef.current) follow(atEnd);
  };

  const toEnd = () => {
    const el = bodyRef.current;
    follow(true);
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    setScrollTop(el.scrollTop);
    el.focus({ preventScroll: true });
  };

  // Keys move by line and by page; End goes to the newest line and follows it again.
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const page = Math.max(LOG_ROW, el.clientHeight - LOG_ROW);
    const by: Record<string, () => void> = {
      ArrowDown: () => el.scrollBy({ top: LOG_ROW }),
      ArrowUp: () => el.scrollBy({ top: -LOG_ROW }),
      PageDown: () => el.scrollBy({ top: page }),
      PageUp: () => el.scrollBy({ top: -page }),
      ArrowRight: () => el.scrollBy({ left: 40 }),
      ArrowLeft: () => el.scrollBy({ left: -40 }),
      Home: () => el.scrollTo({ top: 0 }),
      End: toEnd,
    };
    const f = e.altKey || e.ctrlKey || e.metaKey ? undefined : by[e.key];
    if (!f) return;
    e.preventDefault();
    f();
  };

  // New lines are said politely, at most once every 2 s: how many, and the last one.
  const said = React.useRef({ count: n, at: 0, timer: undefined as ReturnType<typeof setTimeout> | undefined });
  const linesRef = React.useRef(lines);
  React.useEffect(() => {
    linesRef.current = lines;
    const s = said.current;
    if (n < s.count) s.count = n;
    if (n === s.count || s.timer) return;
    const flush = () => {
      s.timer = undefined;
      const all = linesRef.current;
      const added = all.length - s.count;
      s.count = all.length;
      if (added <= 0) return;
      s.at = Date.now();
      const text = plain(all[all.length - 1])
        .trim()
        .slice(0, 160);
      announce(added === 1 ? tr('新增 1 行：{text}', { text }) : tr('新增 {n} 行：{text}', { n: added, text }));
    };
    s.timer = setTimeout(flush, Math.max(0, s.at + ANNOUNCE_EVERY - Date.now()));
  }, [n, lines]);
  React.useEffect(() => {
    const s = said.current;
    return () => {
      if (s.timer) clearTimeout(s.timer);
      s.timer = undefined;
    };
  }, []);

  const allText = () => lines.map(plain).join('\n') + (n ? '\n' : '');

  const onCopy = () => copy(allText(), undefined, () => announce(tr('無法複製，瀏覽器不允許使用剪貼簿')));

  const onDownload = () => {
    // jsdom (apps' tests) has Node's URL.createObjectURL but cannot follow the link: it reports a navigation error.
    if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function' || typeof Blob === 'undefined' || /jsdom/i.test(navigator.userAgent)) return;
    const url = URL.createObjectURL(new Blob([allText()], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // The rows in view, plus some above and below; while following, the last ones.
  const top = following ? Math.max(0, total - viewport) : scrollTop;
  // The line at a height: by row count, or with wrap the last line starting at or above it.
  const lineAt = (y: number) => {
    if (!offsets) return Math.floor(y / LOG_ROW);
    let lo = 0;
    let hi = n;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (offsets[mid] <= y) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  };
  const first = Math.max(0, lineAt(top - PAD) - OVERSCAN);
  const last = Math.min(n, lineAt(top - PAD + viewport) + 1 + OVERSCAN);
  // The gutter: the elapsed time, the line number or nothing; its width in character cells.
  const col = gutter === undefined ? (summary.timed ? 'time' : 'line') : gutter;
  const gutterCells = col === 'time' ? (summary.hours ? 7 : 5) : col === 'line' ? String(Math.max(1, n)).length : 0;
  const rows: React.ReactNode[] = [];
  for (let i = first; i < last; i++) {
    const line = lines[i];
    const text = plain(line);
    const bad = error(line, text);
    rows.push(
      // CodeView's line and number column, one row of LOG_ROW px.
      <div key={i} data-i={i} className={cx('ui-cv-line ui-log-row', bad && 'is-error')}>
        {col ? (
          <span className="ui-cv-num ui-log-num" aria-hidden={col === 'line' ? true : undefined}>
            {col === 'line' ? i + 1 : line.at === undefined ? '' : formatElapsed(line.at)}
          </span>
        ) : null}
        <span className="ui-log-text">{text}</span>
      </div>,
    );
  }

  // wrap: the drawn rows' heights; a change draws again with the new offsets.
  const rowsRef = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const box = rowsRef.current;
    if (!wrap || !box) return;
    let next: Map<number, number> | null = null;
    for (const row of box.children) {
      const i = Number((row as HTMLElement).dataset.i);
      const h = (row as HTMLElement).offsetHeight;
      if (h > 0 && sized.h.get(i) !== h) (next ??= new Map(sized.h)).set(i, h);
    }
    if (next) setSized({ w: sized.w, h: next });
  }, [wrap, sized, first, last, lines]);

  return (
    <div
      className={cx('ui-cv ui-log', !col && 'no-nums', wrap && 'is-wrap', className)}
      style={{ '--log-num-cells': gutterCells, '--log-text-cells': summary.width } as React.CSSProperties}
    >
      {/* CodeView's header: the title at the left, icon buttons at the right (their names are the words). */}
      <div className="ui-cv-head">
        {title ? (
          <span className="ui-cv-title ui-log-title" title={typeof title === 'string' ? title : undefined}>
            {title}
          </span>
        ) : null}
        <IconButton
          className={cx('ui-cv-copy', copied && 'is-copied')}
          variant="quiet"
          label={copied ? tr('已複製') : tr('複製')}
          icon={copied ? CHECK : 'copy'}
          onClick={onCopy}
          disabled={n === 0}
        />
        <IconButton className="ui-cv-copy ui-log-download" variant="quiet" label={tr('下載')} icon="download-simple" onClick={onDownload} disabled={n === 0} />
      </div>
      <div className="ui-log-frame">
        <div
          ref={bodyRef}
          className="ui-cv-body ui-log-body"
          role="log"
          aria-label={label}
          // Announcements are throttled (see above): the rows that virtualization adds and removes are not news.
          aria-live="off"
          tabIndex={0}
          style={{ height }}
          onScroll={onScroll}
          onKeyDown={onKeyDown}
        >
          {n === 0 ? (
            <div className="ui-log-empty">{emptyText ?? tr('還沒有輸出')}</div>
          ) : (
            <div className="ui-log-inner" style={{ height: total - 2 * PAD }}>
              <div ref={rowsRef} className="ui-log-rows" style={{ top: offsets ? offsets[first] : first * LOG_ROW }}>
                {rows}
              </div>
            </div>
          )}
        </div>
        {!following && n > 0 && (
          <Button variant="secondary" icon="arrow-down" className="ui-log-latest" onClick={toEnd}>
            {tr('回到最新')}
          </Button>
        )}
      </div>
    </div>
  );
}

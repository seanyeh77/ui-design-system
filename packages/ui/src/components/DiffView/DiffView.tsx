import * as React from 'react';
import { tr } from '../../i18n';
import { cx, monoNums, resizeObserver } from '../../internal/util';
import { devWarn } from '../../internal/dev';
import { Icon } from '../../icons/Icon';
import { includeIcons } from '../../icons/store';
import phArrowRight from '../../icons/ph/arrow-right';
import { languageOf, tokenize as builtIn, type Token, type Tokenizer } from '../CodeView/tokens';
import { diffChars, diffLines, splitLines, type DiffOp, type Span } from './diff';

includeIcons(phArrowRight);

/** Side by side from this width of the component's own box (px); narrower, one merged column. */
const SPLIT_FROM = 720;
/** Above this many lines (old and new together) no word marks are worked out, only whole lines. */
const CHAR_LIMIT = 5000;
/** A run of unchanged lines folds only when it hides at least this many lines: a bar in place of one line saves nothing. */
const MIN_FOLD = 2;
const NONE: ReadonlySet<number> = new Set();

export interface DiffViewProps {
  /** The old version of the file. */
  oldText: string;
  /** The new version of the file. */
  newText: string;
  /** Name of the old version in the header, e.g. 「第 3 次送出」. Give it with `newLabel`. */
  oldLabel?: string;
  /** Name of the new version in the header, e.g. 「第 4 次送出」. Give it with `oldLabel`. */
  newLabel?: string;
  /** Path in the header; its extension picks the language when there is no `language`. */
  fileName?: string;
  /** 'c' | 'js' | 'py' | 'sh' | 'plain', or any language your tokenizer knows. Default: from `fileName`. */
  language?: string;
  /** false: no syntax colors. */
  highlight?: boolean;
  /** Replaces the built-in highlighter, as in CodeView. */
  tokenizer?: Tokenizer;
  /** Unchanged lines kept before and after each change; the rest of an unchanged run folds into a bar. Default 3. */
  context?: number;
  /** 'auto' (default): side by side when the component is at least 720 px wide, else one merged column. */
  layout?: 'auto' | 'split' | 'unified';
  /** Accessible name of the view. Default: 「<oldLabel> 和 <newLabel> 的差異」, or the file name. */
  label?: string;
  /** Ground and colours of the code: the page theme's (default) or deep black and pure white; a page sets it for every code view with data-code-theme on <html>. */
  codeTheme?: 'page' | 'contrast';
  /** Extra class on the root element. */
  className?: string;
}

type Row =
  | { k: 'same'; i: number; a: number; b: number }
  | { k: 'del'; i: number; a: number }
  | { k: 'add'; i: number; b: number }
  | { k: 'pair'; i: number; a?: number; b?: number }
  | { k: 'fold'; i: number; n: number };

/** Tokens cut at the changed spans: [class, text, changed]. */
function pieces(tokens: Token[], spans: Span[] | undefined): [string, string, boolean][] {
  const out: [string, string, boolean][] = [];
  let pos = 0;
  for (const [cls, text] of tokens) {
    let i = 0;
    while (i < text.length) {
      const at = pos + i;
      const span = spans?.find((s) => at >= s[0] && at < s[1]);
      const next = spans?.find((s) => s[0] > at);
      const end = span ? Math.min(span[1] - pos, text.length) : next ? Math.min(next[0] - pos, text.length) : text.length;
      out.push([cls, text.slice(i, end), !!span]);
      i = end;
    }
    pos += text.length;
  }
  return out;
}

function lineContent(tokens: Token[] | undefined, spans: Span[] | undefined): React.ReactNode {
  if (!tokens) return null;
  const out: React.ReactNode[] = [];
  let group: React.ReactNode[] = [];
  let k = 0;
  const flush = () => {
    if (group.length)
      out.push(
        <span key={k++} className="ui-dv-chg">
          {group}
        </span>,
      );
    group = [];
  };
  for (const [cls, text, chg] of pieces(tokens, spans)) {
    const el = cls ? (
      <span key={k++} className={cls}>
        {text}
      </span>
    ) : (
      <React.Fragment key={k++}>{text}</React.Fragment>
    );
    if (chg) group.push(el);
    else {
      flush();
      out.push(el);
    }
  }
  flush();
  return out;
}

/** The selected code as plain text, one line per line, without numbers, signs or screen-reader text. Side by side,
 *  only the side the selection starts in. null when the selection is not in body. */
function selectedCode(body: HTMLElement, split: boolean): string | null {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
  const r = sel.getRangeAt(0);
  if (!body.contains(r.commonAncestorContainer)) return null;
  const start = r.startContainer.nodeType === 1 ? (r.startContainer as Element) : r.startContainer.parentElement;
  const side = start?.closest('[data-side]')?.getAttribute('data-side') ?? 'new';
  const frag = r.cloneContents();
  frag.querySelectorAll('[data-nocopy]').forEach((x) => x.remove());
  const rows = [...frag.querySelectorAll('.ui-dv-row')];
  if (!rows.length) return frag.textContent ?? '';
  return rows
    .flatMap((row) =>
      [...row.querySelectorAll<HTMLElement>('.ui-dv-code')]
        .filter((c) => !split || c.closest('[data-side]')?.getAttribute('data-side') === side)
        .map((c) => c.textContent ?? ''),
    )
    .join('\n');
}

/** The difference between two versions of a file: side by side when wide, one merged column when narrow; unchanged
 *  runs fold. */
export function DiffView({
  oldText,
  newText,
  oldLabel,
  newLabel,
  fileName,
  language,
  highlight = true,
  tokenizer,
  context = 3,
  layout = 'auto',
  label,
  codeTheme,
  className,
}: DiffViewProps) {
  devWarn(!!oldLabel !== !!newLabel, 'DiffView', 'only one of oldLabel and newLabel was given, so the header names one version. Give both, or neither.');
  devWarn(
    !(Number.isInteger(context) && context >= 0),
    'DiffView',
    `context must be a whole number of lines, 0 or more (got ${context}); 3 is used. Pass e.g. context={3}.`,
  );
  const ctx = Number.isInteger(context) && context >= 0 ? context : 3;

  const A = React.useMemo(() => splitLines(oldText), [oldText]);
  const B = React.useMemo(() => splitLines(newText), [newText]);
  const ops = React.useMemo(() => diffLines(A, B), [A, B]);
  const lang = language ?? languageOf(fileName);
  const tok = highlight ? (tokenizer ?? builtIn) : null;
  const TA = React.useMemo(() => (tok ? tok(A, lang) : A.map((l): Token[] => [['', l]])), [tok, A, lang]);
  const TB = React.useMemo(() => (tok ? tok(B, lang) : B.map((l): Token[] => [['', l]])), [tok, B, lang]);

  // Word marks: in each changed block the n-th removed line pairs with the n-th added line.
  const marks = React.useMemo(() => {
    const ma = new Map<number, Span[]>();
    const mb = new Map<number, Span[]>();
    if (A.length + B.length > CHAR_LIMIT) return { ma, mb };
    for (let i = 0; i < ops.length;) {
      if (ops[i].t === 'same') {
        i++;
        continue;
      }
      const dels: number[] = [];
      const adds: number[] = [];
      for (; i < ops.length && ops[i].t !== 'same'; i++) {
        const o = ops[i];
        if (o.t === 'del') dels.push(o.a);
        else if (o.t === 'add') adds.push(o.b);
      }
      for (let j = 0; j < Math.min(dels.length, adds.length); j++) {
        const d = diffChars(A[dels[j]], B[adds[j]]);
        if (!d) continue;
        if (d.a.length) ma.set(dels[j], d.a);
        if (d.b.length) mb.set(adds[j], d.b);
      }
    }
    return { ma, mb };
  }, [ops, A, B]);

  const added = ops.filter((o) => o.t === 'add').length;
  const removed = ops.filter((o) => o.t === 'del').length;

  // Expanded runs, by the index of their first op; reset when the texts change.
  const [open, setOpen] = React.useState<{ ops: DiffOp[]; keys: ReadonlySet<number> }>({ ops, keys: new Set() });
  const expanded = open.ops === ops ? open.keys : NONE;
  const [focusAt, setFocusAt] = React.useState<number | null>(null);

  // The ops to show, with folds in the unchanged runs.
  type Item = { op: DiffOp; i: number } | { fold: number; n: number; i: number };
  const items = React.useMemo(() => {
    const out: Item[] = [];
    for (let i = 0; i < ops.length;) {
      if (ops[i].t !== 'same') {
        out.push({ op: ops[i], i });
        i++;
        continue;
      }
      let e = i;
      while (e < ops.length && ops[e].t === 'same') e++;
      const head = i === 0 ? 0 : ctx;
      const tail = e === ops.length ? 0 : ctx;
      const hidden = e - i - head - tail;
      if (hidden >= MIN_FOLD && !expanded.has(i)) {
        for (let j = i; j < i + head; j++) out.push({ op: ops[j], i: j });
        out.push({ fold: i, n: hidden, i: i + head });
        for (let j = e - tail; j < e; j++) out.push({ op: ops[j], i: j });
      } else for (let j = i; j < e; j++) out.push({ op: ops[j], i: j });
      i = e;
    }
    return out;
  }, [ops, ctx, expanded]);

  const root = React.useRef<HTMLDivElement>(null);
  const [wide, setWide] = React.useState(false);
  React.useLayoutEffect(() => {
    const el = root.current;
    if (layout !== 'auto' || !el) return;
    // 0 is hidden (a closed tab or panel): the last width stays.
    const measure = () => {
      if (el.clientWidth > 0) setWide(el.clientWidth >= SPLIT_FROM);
    };
    measure();
    const ro = resizeObserver(measure);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [layout]);
  const split = layout === 'split' || (layout === 'auto' && wide);

  React.useEffect(() => {
    if (focusAt == null) return;
    root.current?.querySelector<HTMLElement>(`[data-op="${focusAt}"]`)?.focus({ preventScroll: true });
  }, [focusAt, items]);

  const rows: Row[] = [];
  for (let x = 0; x < items.length;) {
    const it = items[x];
    if ('fold' in it) {
      rows.push({ k: 'fold', i: it.fold, n: it.n });
      x++;
      continue;
    }
    if (it.op.t === 'same') {
      rows.push({ k: 'same', i: it.i, a: it.op.a, b: it.op.b });
      x++;
      continue;
    }
    if (!split) {
      rows.push(it.op.t === 'del' ? { k: 'del', i: it.i, a: it.op.a } : { k: 'add', i: it.i, b: it.op.b });
      x++;
      continue;
    }
    const dels: { a: number; i: number }[] = [];
    const adds: { b: number; i: number }[] = [];
    for (; x < items.length; x++) {
      const o = items[x];
      if ('fold' in o || o.op.t === 'same') break;
      if (o.op.t === 'del') dels.push({ a: o.op.a, i: o.i });
      else if (o.op.t === 'add') adds.push({ b: o.op.b, i: o.i });
    }
    for (let j = 0; j < Math.max(dels.length, adds.length); j++) rows.push({ k: 'pair', i: dels[j]?.i ?? adds[j].i, a: dels[j]?.a, b: adds[j]?.b });
  }

  const digits = String(Math.max(A.length, B.length, 1)).length;
  const said = (kind: 'same' | 'del' | 'add', n: number) =>
    (kind === 'del' ? tr('差異::刪除') + tr('，') : kind === 'add' ? tr('差異::新增') + tr('，') : '') + tr('第 {n} 行', { n }) + tr('：');
  const num = (n: number | undefined) => (
    <span className="ui-dv-num" aria-hidden="true" data-nocopy="">
      {n ?? ''}
    </span>
  );
  const sign = (kind: 'same' | 'del' | 'add') => (
    <span className="ui-dv-sign" aria-hidden="true" data-nocopy="">
      {kind === 'del' ? '−' : kind === 'add' ? '+' : ''}
    </span>
  );
  const code = (kind: 'same' | 'del' | 'add', n: number, tokens: Token[] | undefined, spans: Span[] | undefined) => (
    <span className="ui-dv-code">
      <span className="ui-visually-hidden ui-dv-sr" data-nocopy="">
        {said(kind, n)}
      </span>
      {lineContent(tokens, spans)}
    </span>
  );
  const half = (side: 'old' | 'new', kind: 'same' | 'del' | 'add' | null, idx: number | undefined) =>
    kind == null || idx == null ? (
      <div className="ui-dv-half is-empty" data-side={side} aria-hidden="true" />
    ) : (
      <div className={cx('ui-dv-half', kind !== 'same' && `is-${kind}`)} data-side={side}>
        {num(idx + 1)}
        {sign(kind)}
        {code(kind, idx + 1, side === 'old' ? TA[idx] : TB[idx], kind === 'same' ? undefined : side === 'old' ? marks.ma.get(idx) : marks.mb.get(idx))}
      </div>
    );

  const body = rows.map((r) => {
    const focus = r.i === focusAt ? -1 : undefined;
    if (r.k === 'fold')
      return (
        <div key={'f' + r.i} role="listitem" className="ui-dv-fold" data-nocopy="">
          <button
            type="button"
            className="ui-dv-more"
            onClick={() => {
              const keys = new Set(expanded);
              keys.add(r.i);
              setOpen({ ops, keys });
              const at = r.i === 0 ? 0 : r.i + ctx;
              setFocusAt(at);
            }}
          >
            <span>{monoNums(tr('顯示 {n} 行未變更', { n: '\u0001' }), [r.n])}</span>
          </button>
        </div>
      );
    if (split) {
      const a = r.k === 'same' || r.k === 'pair' ? r.a : undefined;
      const b = r.k === 'same' || r.k === 'pair' ? r.b : undefined;
      const same = r.k === 'same';
      return (
        <div key={r.i} role="listitem" className="ui-dv-row is-split" data-op={r.i} tabIndex={focus}>
          {half('old', a == null ? null : same ? 'same' : 'del', a)}
          {half('new', b == null ? null : same ? 'same' : 'add', b)}
        </div>
      );
    }
    if (r.k === 'same')
      return (
        <div key={r.i} role="listitem" className="ui-dv-row" data-op={r.i} tabIndex={focus}>
          {num(r.a + 1)}
          {num(r.b + 1)}
          {sign('same')}
          {code('same', r.b + 1, TB[r.b], undefined)}
        </div>
      );
    if (r.k === 'del')
      return (
        <div key={r.i} role="listitem" className="ui-dv-row is-del" data-op={r.i} tabIndex={focus}>
          {num(r.a + 1)}
          {num(undefined)}
          {sign('del')}
          {code('del', r.a + 1, TA[r.a], marks.ma.get(r.a))}
        </div>
      );
    if (r.k === 'add')
      return (
        <div key={r.i} role="listitem" className="ui-dv-row is-add" data-op={r.i} tabIndex={focus}>
          {num(undefined)}
          {num(r.b + 1)}
          {sign('add')}
          {code('add', r.b + 1, TB[r.b], marks.mb.get(r.b))}
        </div>
      );
    return null;
  });

  const name =
    label ??
    (oldLabel && newLabel
      ? tr('{old} 和 {new} 的差異', { old: oldLabel, new: newLabel })
      : fileName
        ? tr('{file} 的差異', { file: fileName })
        : tr('程式碼差異'));

  return (
    <div
      ref={root}
      role="region"
      aria-label={name}
      className={cx('ui-dv ui-code-ground', split ? 'is-split' : 'is-unified', className)}
      data-code-theme={codeTheme}
      style={{ '--ui-dv-num': `calc(${digits}ch + 20px)` } as React.CSSProperties}
    >
      <div className="ui-dv-head">
        {fileName ? <span className="ui-dv-file">{fileName}</span> : null}
        {oldLabel || newLabel ? (
          <span className="ui-dv-labels">
            {oldLabel ? <span className="ui-dv-label">{oldLabel}</span> : null}
            {oldLabel && newLabel ? (
              <>
                <Icon name="arrow-right" size={16} className="ui-dv-arrow" />
                <span className="ui-visually-hidden"> {tr('到')} </span>
              </>
            ) : null}
            {newLabel ? <span className="ui-dv-label">{newLabel}</span> : null}
          </span>
        ) : null}
        <span className="ui-dv-counts">
          <span className="ui-visually-hidden">{tr('新增 {a} 行，刪除 {d} 行', { a: added, d: removed })}</span>
          <span className="ui-dv-add-n ui-num" aria-hidden="true">
            +{added}
          </span>
          <span className="ui-dv-del-n ui-num" aria-hidden="true">
            {'−'}
            {removed}
          </span>
        </span>
      </div>
      <div
        className="ui-dv-body"
        role="list"
        onCopy={(e) => {
          const text = selectedCode(e.currentTarget, split);
          if (text == null) return;
          e.preventDefault();
          e.clipboardData.setData('text/plain', text);
        }}
      >
        {added + removed === 0 ? (
          <div role="listitem" className="ui-dv-note">
            {tr('兩個版本相同')}
          </div>
        ) : null}
        {body}
      </div>
    </div>
  );
}

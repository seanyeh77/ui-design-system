import * as React from 'react';
import { format } from '../../format';
import { tr } from '../../i18n';
import { Icon } from '../../icons/Icon';
import { includeIcons } from '../../icons/store';
import phCaretLeft from '../../icons/ph/caret-left';
import phCaretRight from '../../icons/ph/caret-right';
import phDots from '../../icons/ph/dots-three';
import { FloatingPanel } from '../../internal/FloatingPanel';
import { cx, monoNums, useWidth } from '../../internal/util';
import { Button } from '../Button/Button';
import { TextField } from '../TextField/TextField';
import type { UnitOf } from './Toolbar';
import type { Row } from './types';
import type { ShownRows } from './useRows';

includeIcons(phCaretLeft, phCaretRight, phDots);

const GAP = -1;
/** At most this many numbers and gaps, however wide the table. */
const MOST = 9;

/** The page numbers (from 0) that go in n places: every page, or the first, the last and those around the current one,
 *  with GAP where pages are left out. n is at least 5. */
export function pageList(pages: number, now: number, n: number): number[] {
  const run = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => from + i);
  if (pages <= n) return run(0, pages);
  if (now <= n - 4) return [...run(0, n - 2), GAP, pages - 1];
  if (now >= pages - n + 3) return [0, GAP, ...run(pages - n + 2, pages)];
  const from = now - Math.floor((n - 4) / 2);
  return [0, GAP, ...run(from, from + n - 4), GAP, pages - 1];
}

/** px a number's button takes with the 4 px after it (.ui-dt-page: at least 36 px, Geist Mono digits). */
const buttonW = (page: number) => Math.max(36, String(page + 1).length * 10 + 18) + 4;

/** How many places fit in width (px; 0: not measured yet), by the widest numbers so it is the same on every page. 0: not
 *  even five fit. */
function placesIn(width: number, pages: number): number {
  for (let n = Math.min(pages, MOST); n >= Math.min(pages, 5); n--) {
    const all = pageList(pages, pages - 1, n).reduce((sum, p) => sum + buttonW(p === GAP ? 0 : p), 2 * buttonW(0));
    if (!width || all - 4 <= width) return n;
  }
  return 0;
}

/** Opens a small form that goes to any page by its number. */
function GoTo({
  pages,
  pageNow,
  onPage,
  children,
  label,
}: {
  pages: number;
  pageNow: number;
  onPage: (n: number) => void;
  children: React.ReactNode;
  label: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState('');
  const [wrong, setWrong] = React.useState(false);
  const change = (o: boolean) => {
    setOpen(o);
    setText('');
    setWrong(false);
  };
  return (
    <FloatingPanel
      open={open}
      onOpenChange={change}
      side="top"
      align="center"
      className="ui-popover ui-dt-goto"
      aria-label={tr('前往其他頁')}
      trigger={
        <button type="button" className="ui-dt-page" aria-label={label}>
          {children}
        </button>
      }
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          // The table may sit in a form of the page: this one is not it.
          e.stopPropagation();
          const n = Number(text.trim());
          if (!text.trim() || !Number.isInteger(n) || n < 1 || n > pages) return setWrong(true);
          change(false);
          if (n - 1 !== pageNow) onPage(n - 1);
        }}
      >
        <TextField
          label={tr('前往第幾頁')}
          inputMode="numeric"
          autoComplete="off"
          value={text}
          onChange={(v) => {
            setText(v);
            setWrong(false);
          }}
          hint={tr('1 至 {n}', { n: format.number(pages) })}
          error={wrong ? tr('請輸入 1 至 {n} 的整數', { n: format.number(pages) }) : undefined}
        />
        <Button type="submit" variant="primary">
          {tr('前往')}
        </Button>
      </form>
    </FloatingPanel>
  );
}

interface PagesProps<R extends Row> {
  rows: ShownRows<R>;
  pageSize: number;
  loading: boolean | undefined;
  /** More rows exist than are loaded: the total is written as 「已載入」. */
  partial: boolean | undefined;
  unitOf: UnitOf;
  onPage: (n: number) => void;
}

/** Under the table: the range of rows on this page and the page numbers. One page: the count above the table already
 *  says how many rows there are, so nothing. While loading the count is not known yet: no range from the rows of before. */
export function Pages<R extends Row>(p: PagesProps<R>) {
  return p.rows.pages <= 1 || p.loading ? null : <PageRow {...p} />;
}

function PageRow<R extends Row>({ rows, pageSize, partial, unitOf, onPage }: PagesProps<R>) {
  const { pages, pageNow, start } = rows;
  const n = rows.list.length;
  const foot = React.useRef<HTMLDivElement>(null);
  const nav = React.useRef<HTMLElement>(null);
  const places = placesIn(useWidth(foot), pages);
  // The gap whose form chose the page can be gone on that page: focus goes to the page's own number.
  const jumped = React.useRef(false);
  React.useEffect(() => {
    if (!jumped.current) return;
    jumped.current = false;
    const id = requestAnimationFrame(() => {
      if (document.activeElement === document.body) nav.current?.querySelector<HTMLElement>('[aria-current="page"]')?.focus();
    });
    return () => cancelAnimationFrame(id);
  }, [pageNow]);
  const jump = (to: number) => {
    jumped.current = true;
    onPage(to);
  };
  const range = partial ? '第 {a} 至 {b} {unit}，已載入 {n} {unit}' : '第 {a} 至 {b} {unit}，共 {n} {unit}';
  const list = places ? pageList(pages, pageNow, places) : [];
  return (
    <div className="ui-dt-foot" ref={foot}>
      <span className="ui-dt-range">
        {monoNums(tr(range, { a: '\u0001', b: '\u0002', n: '\u0003', unit: unitOf(n) }), [start + 1, Math.min(n, start + pageSize), format.number(n)])}
      </span>
      <nav className="ui-dt-pages" aria-label={tr('分頁')} ref={nav}>
        <button type="button" className="ui-dt-page" aria-label={tr('上一頁')} disabled={pageNow === 0} onClick={() => onPage(pageNow - 1)}>
          <Icon name="caret-left" size={16} />
        </button>
        {places ? (
          list.map((i, at) =>
            i === GAP ? (
              <GoTo
                key={at === 1 ? 'before' : 'after'}
                pages={pages}
                pageNow={pageNow}
                onPage={jump}
                label={tr('第 {a} 至 {b} 頁，前往其他頁', { a: list[at - 1] + 2, b: list[at + 1] })}
              >
                <Icon name="dots-three" size={16} />
              </GoTo>
            ) : (
              <button
                key={i}
                type="button"
                className={cx('ui-dt-page', i === pageNow && 'is-on')}
                aria-current={i === pageNow ? 'page' : undefined}
                onClick={() => onPage(i)}
              >
                {String(i + 1)}
              </button>
            ),
          )
        ) : (
          <GoTo pages={pages} pageNow={pageNow} onPage={jump} label={tr('第 {a} 頁，共 {n} 頁，前往其他頁', { a: pageNow + 1, n: pages })}>
            {`${pageNow + 1} / ${pages}`}
          </GoTo>
        )}
        <button type="button" className="ui-dt-page" aria-label={tr('下一頁')} disabled={pageNow >= pages - 1} onClick={() => onPage(pageNow + 1)}>
          <Icon name="caret-right" size={16} />
        </button>
      </nav>
    </div>
  );
}

import * as React from 'react';
import { beforeEach, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { DataTable, type DataTableProps } from '../../index';

// groupBy, value and onChange, density, fill, scrollRef.

beforeEach(() => page.viewport(1280, 800));

type Z = { id: string; name: string; g?: string | null; t: number };
const ROWS: Z[] = [
  { id: 'x', name: '接線室', t: 21 },
  { id: 's1', name: '南 1', g: '南側', t: 23 },
  { id: 'n1', name: '北 1', g: '北側', t: 25 },
  { id: 's2', name: '南 2', g: '南側', t: 29 },
  { id: 'n2', name: '北 2', g: '北側', t: 22 },
  { id: 'a1', name: '走道', g: '次要', t: 24 },
];
const cols: DataTableProps<Z>['columns'] = [
  { key: 'name', label: '區域', width: 120 },
  { key: 't', label: '溫度', numeric: true, unit: '°C' },
];
type P = Partial<Omit<DataTableProps<Z>, 'rowHref' | 'onRowOpen'>>;
const table = (p: P = {}, width = 500) => (
  <div style={{ width }}>
    <DataTable<Z> label="區域" rows={ROWS} columns={cols} urlSync={false} unit="區" groupBy={{ key: 'g' }} {...p} />
  </div>
);
const names = (c: Element) => [...c.querySelectorAll('.ui-dt-group-name')].map((e) => e.textContent);
const ids = (c: Element) => [...c.querySelectorAll<HTMLElement>('[data-rid]')].map((e) => e.dataset.rid);
const many: Z[] = ['甲', '乙', '丙'].flatMap((g) => Array.from({ length: 20 }, (_, i) => ({ id: g + i, name: g + i, g, t: i })));
const box = (c: Element) => c.querySelector('.ui-dt-scroll') as HTMLElement;

test('groups keep their order while a sort works inside each; rows without a group come last', async () => {
  const { container, rerender } = render(table());
  expect(names(container)).toEqual(['南側', '北側', '次要', '未分組']);
  expect(ids(container)).toEqual(['s1', 's2', 'n1', 'n2', 'a1', 'x']);
  await userEvent.click(screen.getByRole('button', { name: '溫度' }));
  expect(ids(container)).toEqual(['s2', 's1', 'n1', 'n2', 'a1', 'x']);
  rerender(table({ groupBy: { key: 'g', order: ['次要', '沒有這組', '北側'] } }));
  expect(names(container)).toEqual(['次要', '北側', '南側', '未分組']);
  const group = screen.getByRole('rowgroup', { name: '北側' });
  expect(group.textContent).toContain('2 區');
  expect(container.querySelector('.is-even')).toBeNull();
  const row = container.querySelector('[data-rid="n1"]') as HTMLElement;
  expect(document.getElementById(row.getAttribute('aria-describedby') ?? '')?.textContent).toBe('北側');
});

test('no row with a group: no headings, an ordinary table body', () => {
  const { container } = render(table({ rows: ROWS.map((r) => ({ ...r, g: null })) }));
  expect(container.querySelector('.ui-dt-grouphead')).toBeNull();
  expect(container.querySelector('.ui-dt-body')?.getAttribute('role')).toBe('rowgroup');
});

test('plain: only defaultClosed folds; band: every group folds; no pages', async () => {
  const { container, rerender } = render(table({ rows: [...ROWS, ...many], groupBy: { key: 'g', defaultClosed: ['次要'] } }));
  expect(container.querySelector('.ui-dt-foot')).toBeNull();
  const heads = container.querySelectorAll('.ui-dt-grouphead button');
  expect(heads.length).toBe(1);
  expect(heads[0].getAttribute('aria-expanded')).toBe('false');
  expect(ids(container)).not.toContain('a1');
  await userEvent.click(heads[0]);
  expect(heads[0].getAttribute('aria-expanded')).toBe('true');
  expect(ids(container)).toContain('a1');
  rerender(table({ groupBy: { key: 'g', header: 'band' } }));
  expect(container.querySelectorAll('.ui-dt-grouphead button').length).toBe(4);
});

test('closed is controlled; a search opens every group and does not change it', async () => {
  const onClosedChange = vi.fn();
  function Page() {
    const [closed, setClosed] = React.useState<string[]>(['次要', '北側']);
    return table({ groupBy: { key: 'g', header: 'band', closed, onClosedChange: (c) => (onClosedChange(c), setClosed(c)) } });
  }
  const { container } = render(<Page />);
  expect(ids(container)).toEqual(['s1', 's2', 'x']);
  await userEvent.click(screen.getByRole('button', { name: /北側/ }));
  expect(onClosedChange).toHaveBeenLastCalledWith(['次要']);
  expect(ids(container)).toContain('n1');
  const search = screen.getByRole('searchbox');
  await userEvent.type(search, '走道');
  await waitFor(() => expect(ids(container)).toEqual(['a1']));
  // Folding a match lasts for this search only and is not the page's.
  await userEvent.click(screen.getByRole('button', { name: /次要/ }));
  expect(ids(container)).toEqual([]);
  expect(names(container)).toEqual(['次要']);
  expect(onClosedChange).toHaveBeenCalledTimes(1);
  await userEvent.clear(search);
  await waitFor(() => expect(names(container).length).toBe(4));
  expect(ids(container)).not.toContain('a1');
});

test('note shows on a folded group too', () => {
  const note = (rows: Z[]) => (rows.some((r) => r.t > 28) ? { tone: 'danger' as const, text: '1 區超過上限' } : null);
  const { container } = render(table({ groupBy: { key: 'g', header: 'band', defaultClosed: ['南側'], note } }));
  const notes = container.querySelectorAll('.ui-dt-group-note');
  expect(notes.length).toBe(1);
  expect(notes[0].classList.contains('is-danger')).toBe(true);
  expect(screen.getByRole('button', { name: /南側.*1 區超過上限/ }).getAttribute('aria-expanded')).toBe('false');
});

test('the heading sizes: plain 28 px without a line; band 40 px, 32 px compact; rows 48 and 32 px', () => {
  const { container, rerender } = render(table());
  const h = (sel: string) => (container.querySelector(sel) as HTMLElement).clientHeight;
  expect(h('.ui-dt-grouphead')).toBe(28);
  expect(getComputedStyle(container.querySelector('.ui-dt-grouphead') as HTMLElement).borderBottomWidth).toBe('0px');
  expect(h('[data-rid]')).toBe(48);
  rerender(table({ groupBy: { key: 'g', header: 'band' } }));
  expect(h('.ui-dt-grouphead')).toBe(40);
  rerender(table({ groupBy: { key: 'g', header: 'band' }, density: 'compact' }));
  expect(h('.ui-dt-grouphead')).toBe(32);
  expect(h('[data-rid]')).toBe(32);
  expect(h('.ui-dt-head')).toBe(32);
});

test.each(['comfortable', 'compact'] as const)('the heading of the group in view stays right under the column headings (%s)', (density) => {
  const { container } = render(table({ rows: many, density, groupBy: { key: 'g', header: 'band' } }));
  const b = box(container);
  b.scrollTop = many.length * 8;
  const head = (container.querySelector('.ui-dt-head') as HTMLElement).getBoundingClientRect();
  const first = (container.querySelector('.ui-dt-grouphead') as HTMLElement).getBoundingClientRect();
  // Up to 1 px under the line of the column headings, never a gap.
  expect(first.top).toBeLessThanOrEqual(head.bottom);
  expect(first.top).toBeGreaterThanOrEqual(head.bottom - 1);
});

test('folding a group whose heading is held at the top keeps the heading in view', async () => {
  const { container } = render(table({ rows: many, groupBy: { key: 'g', header: 'band' } }));
  const b = box(container);
  const second = container.querySelectorAll<HTMLElement>('.ui-dt-group')[1];
  b.scrollTop = 20 * 49 + 40 + 500;
  await userEvent.click(second.querySelector('button') as HTMLElement);
  const top = (second.firstElementChild as HTMLElement).getBoundingClientRect().top;
  const head = (container.querySelector('.ui-dt-head') as HTMLElement).getBoundingClientRect();
  expect(second.querySelectorAll('[data-rid]').length).toBe(0);
  expect(top).toBeGreaterThanOrEqual(head.bottom - 1);
  expect(top).toBeLessThan(b.getBoundingClientRect().bottom);
});

test('value and onChange: a click or Enter selects; the row says it is the current one', async () => {
  const onChange = vi.fn();
  const { container } = render(table({ value: 'n1', onChange }));
  const row = (id: string) => container.querySelector(`[data-rid="${id}"]`) as HTMLElement;
  expect(row('n1').getAttribute('aria-current')).toBe('true');
  expect(row('n1').classList.contains('is-selected')).toBe(true);
  expect(row('n2').getAttribute('aria-current')).toBeNull();
  await userEvent.click(row('n2').lastElementChild as HTMLElement);
  expect(onChange).toHaveBeenCalledWith('n2', ROWS[4]);
  const btn = screen.getByRole('button', { name: '南 1' });
  btn.focus();
  await userEvent.keyboard('{Enter}');
  expect(onChange).toHaveBeenLastCalledWith('s1', ROWS[1]);
  expect(onChange).toHaveBeenCalledTimes(2);
});

test('a new value scrolls the table box only, opens the group, and leaves the focus; the reader can still fold it', async () => {
  const p = (value: string) => (
    <>
      <button>外面</button>
      {table({ rows: many, value, onChange: () => {}, groupBy: { key: 'g', header: 'band', defaultClosed: ['丙'] } })}
      <div style={{ height: 3000 }} />
    </>
  );
  const { container, rerender } = render(p('甲0'));
  const b = box(container);
  const inView = (id: string) => {
    const r = (container.querySelector(`[data-rid="${id}"]`) as HTMLElement).getBoundingClientRect();
    const head = (container.querySelector('.ui-dt-head') as HTMLElement).getBoundingClientRect();
    return r.top >= head.bottom + 40 - 1 && r.bottom <= b.getBoundingClientRect().bottom + 1;
  };
  expect(b.scrollTop).toBe(0);
  screen.getByRole('button', { name: '外面' }).focus();
  const at = window.scrollY;
  rerender(p('丙10'));
  expect(inView('丙10')).toBe(true);
  rerender(p('甲3'));
  expect(inView('甲3')).toBe(true);
  // The group folds again once the selection left it.
  expect(ids(container)).not.toContain('丙10');
  expect(window.scrollY).toBe(at);
  expect(document.activeElement?.textContent).toBe('外面');
  // Scrolling away is the reader's: another render does not pull the box back.
  b.scrollTop = 900;
  rerender(p('甲3'));
  expect(b.scrollTop).toBe(900);
  b.scrollTop = 0;
  await userEvent.click(screen.getByRole('button', { name: /^甲 / }));
  expect(ids(container)).not.toContain('甲3');
});

test('fill: the table is as tall as its room, the rows scroll in it; few rows leave it shorter', () => {
  const at = (rows: Z[], style: React.CSSProperties) => (
    <div style={{ width: 500, height: 300, ...style }}>
      <DataTable<Z> label="區域" rows={rows} columns={cols} urlSync={false} toolbar={false} fill groupBy={{ key: 'g' }} />
    </div>
  );
  const { container, rerender } = render(at(many, {}));
  const b = box(container);
  expect(b.getBoundingClientRect().height).toBe(300);
  expect(b.scrollHeight).toBeGreaterThan(1000);
  rerender(at(many, { display: 'flex', flexDirection: 'column' }));
  expect(b.getBoundingClientRect().height).toBe(300);
  rerender(at(ROWS.slice(1, 3), {}));
  expect(b.getBoundingClientRect().height).toBeLessThan(220);
  expect(b.scrollHeight).toBe(b.clientHeight);
});

test('fill in a column without a height: as tall as its rows, and it gives way when they do not fit', () => {
  const at = (rows: Z[]) => (
    <div style={{ width: 500, height: 400, display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: '0 1 auto', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <div data-testid="above" style={{ height: 60 }} />
        <DataTable<Z> label="區域" rows={rows} columns={cols} urlSync={false} toolbar={false} fill pageSize={100} />
      </div>
    </div>
  );
  const { container, rerender } = render(at(ROWS.slice(0, 2)));
  const b = box(container);
  expect(b.scrollHeight).toBe(b.clientHeight);
  expect(b.clientHeight).toBeGreaterThan(130);
  rerender(at(many));
  expect(Math.abs(b.getBoundingClientRect().height - 340)).toBeLessThan(0.5);
  expect(screen.getByTestId('above').offsetHeight).toBe(60);
});

test('scrollRef is the box; every row has its id in data-rid', () => {
  const ref = React.createRef<HTMLDivElement>();
  const { container } = render(table({ scrollRef: ref }));
  expect(ref.current).toBe(box(container));
  expect(ids(ref.current as HTMLElement).length).toBe(ROWS.length);
});

test('every group folded: the headings stay, not 「沒有符合的資料」', () => {
  const { container } = render(table({ groupBy: { key: 'g', header: 'band', closed: ['南側', '北側', '次要', ''], onClosedChange: () => {} } }));
  expect(names(container).length).toBe(4);
  expect(container.querySelector('.ui-dt-empty')).toBeNull();
});

test('a table scrolled sideways keeps the whole heading in view; without need it does not scroll', () => {
  const wide = [...cols, { key: 'id' as const, label: '代號', width: 600 }];
  const note = () => ({ tone: 'warning' as const, text: '1 區注意' });
  const { container, rerender } = render(table({ rows: many, groupBy: { key: 'g', note } }));
  const b = box(container);
  expect(b.scrollWidth).toBe(b.clientWidth);
  rerender(table({ rows: many, columns: wide, cards: false, groupBy: { key: 'g', note } }));
  expect(b.scrollWidth).toBeGreaterThan(b.clientWidth);
  b.scrollLeft = 200;
  const left = b.getBoundingClientRect().left;
  const end = (container.querySelector('.ui-dt-group-note') as HTMLElement).getBoundingClientRect();
  expect((container.querySelector('.ui-dt-group-name') as HTMLElement).getBoundingClientRect().left).toBeGreaterThanOrEqual(left);
  expect(end.right).toBeLessThanOrEqual(left + b.clientWidth + 1);
});

test('place counts inside each group; bulk 「全選」 takes the rows of the open groups', async () => {
  const bulk = vi.fn((_ids: string[]) => null);
  const { container } = render(
    table({ place: true, bulkActions: bulk, defaultSort: [{ key: 't' }], groupBy: { key: 'g', header: 'band', defaultClosed: ['次要'] } }),
  );
  expect([...container.querySelectorAll('.ui-dt-place-n')].map((e) => e.textContent)).toEqual(['1', '2', '1', '2', '1']);
  await userEvent.click(screen.getByRole('checkbox', { name: '全選' }));
  expect(bulk.mock.lastCall?.[0].sort()).toEqual(['n1', 'n2', 's1', 's2', 'x']);
});

test('a long name is cut with the count and note whole; cards hold the heading above their group', async () => {
  const long = '北側機櫃列（三樓東翼，含備援冷卻迴路與測試機櫃與其他設備）';
  const rows = ROWS.map((r) => (r.g === '北側' ? { ...r, g: long } : r));
  const groupBy = { key: 'g' as const, header: 'band' as const, note: () => ({ tone: 'warning' as const, text: '1 區注意' }) };
  const { container } = render(table({ rows, groupBy }, 340));
  const name = [...container.querySelectorAll<HTMLElement>('.ui-dt-group-name')].find((e) => e.textContent === long) as HTMLElement;
  expect(name.scrollWidth).toBeGreaterThan(name.clientWidth);
  const note = name.parentElement?.querySelector('.ui-dt-group-note') as HTMLElement;
  expect(note.getBoundingClientRect().right).toBeLessThanOrEqual(box(container).getBoundingClientRect().right);
  await userEvent.setup().hover(name);
  await waitFor(() => expect(document.querySelector('.ui-tooltip')?.textContent).toBe(long));
  await page.viewport(390, 800);
  await waitFor(() => expect(container.querySelector('.ui-dt.is-cards')).not.toBeNull());
  expect(name.scrollWidth).toBe(name.clientWidth);
  // One line: 36 px, not the 48 px of a touch target (touch.test.tsx).
  const short = [...container.querySelectorAll<HTMLElement>('.ui-dt-group-name')].find((e) => e.textContent === '南側') as HTMLElement;
  expect((short.closest('.ui-dt-group-in') as HTMLElement).offsetHeight).toBe(36);
});

test('cards: one line between two cards of a group, none under its heading', async () => {
  await page.viewport(390, 800);
  const { container } = render(table({ groupBy: { key: 'g', header: 'band' } }, 350));
  await waitFor(() => expect(container.querySelector('.ui-dt.is-cards')).not.toBeNull());
  const line = (id: string) => {
    const st = getComputedStyle(container.querySelector(`[data-rid="${id}"]`) as HTMLElement);
    return [st.borderTopWidth, st.borderBottomWidth];
  };
  expect(line('s1')).toEqual(['0px', '0px']);
  expect(line('s2')).toEqual(['1px', '0px']);
});

test('a table narrower than 480 px keeps the column borders that drag', () => {
  const { container } = render(table({}, 400));
  const grip = container.querySelector('.ui-dt-head .ui-col-resize') as HTMLElement;
  expect(container.querySelector('.ui-dt.is-cards')).toBeNull();
  expect(grip.getBoundingClientRect().height).toBeGreaterThan(40);
});

test('the next heading slides over the one held at the top; neither covers the column headings', () => {
  const { container } = render(table({ rows: many, stickyFirst: true }));
  const b = box(container);
  const [first, second] = container.querySelectorAll<HTMLElement>('.ui-dt-grouphead');
  const head = (container.querySelector('.ui-dt-head') as HTMLElement).getBoundingClientRect();
  b.scrollTop += second.getBoundingClientRect().top - head.bottom - 14;
  // Half over it: the first one has not moved.
  expect(Math.abs(second.getBoundingClientRect().top - head.bottom - 14)).toBeLessThanOrEqual(1);
  expect(Math.abs(first.getBoundingClientRect().top - head.bottom)).toBeLessThanOrEqual(1);
  const at = (y: number) => document.elementFromPoint(head.left + 30, y);
  expect(at(head.bottom - 5)?.closest('.ui-dt-head')).not.toBeNull();
  expect(at(head.bottom + 5)?.closest('.ui-dt-grouphead')).toBe(first);
  expect(at(head.bottom + 20)?.closest('.ui-dt-grouphead')).toBe(second);
  b.scrollTop += 60;
  expect(at(head.bottom - 5)?.closest('.ui-dt-head')).not.toBeNull();
  expect(at(head.bottom + 14)?.closest('.ui-dt-grouphead')).toBe(second);
});

test('a heading under another one comes back into view when the keyboard reaches it', async () => {
  const { container } = render(table({ rows: many, groupBy: { key: 'g', header: 'band' } }));
  const b = box(container);
  const heads = container.querySelectorAll<HTMLElement>('.ui-dt-grouphead');
  b.scrollTop = 20 * 49 + 40 + 300;
  (heads[1].querySelector('button') as HTMLElement).focus();
  await userEvent.tab({ shift: true });
  const btn = heads[0].querySelector('button') as HTMLElement;
  expect(document.activeElement).toBe(btn);
  const r = btn.getBoundingClientRect();
  expect(document.elementFromPoint(r.left + 40, r.top + 20)?.closest('button')).toBe(btn);
});

test('the last column ends 12 px from the edge; its heading keeps the room of its border', () => {
  const { container } = render(table());
  const pad = (sel: string) => getComputedStyle(container.querySelector(sel) as HTMLElement).paddingRight;
  expect(pad('[data-rid] > .is-lastcol')).toBe('12px');
  expect(pad('.ui-dt-head > .is-lastcol')).toBe('24px');
});

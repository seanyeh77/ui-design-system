import * as React from 'react';
import { beforeEach, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { DataTable, type DataTableProps } from '../../index';

// density="compact" in a side panel: narrow columns, the sort arrow over the padding.

beforeEach(() => page.viewport(1280, 800));

const ROWS = [
  { id: 'n1', name: '北列 1', temp: 23.4, rh: 48, kw: 12.1 },
  { id: 'n2', name: '北列 2', temp: 24.1, rh: 47, kw: 18.6 },
  { id: 's1', name: '南列 1', temp: 28.6, rh: 49, kw: 15.1 },
];
type R = (typeof ROWS)[number];
const cols: DataTableProps<R>['columns'] = [
  { key: 'name', label: '區域', width: 64 },
  { key: 'temp', label: '溫度', numeric: true, unit: '°C', decimals: 1 },
  { key: 'rh', label: '濕度', numeric: true, unit: '%' },
  { key: 'kw', label: '用電', numeric: true, unit: 'kW', decimals: 1 },
];
const table = (p: Partial<DataTableProps<R>> = {}, width = 287) => (
  <div style={{ width }}>
    <DataTable<R> label="區域" rows={ROWS} columns={cols} cards={false} stickyFirst density="compact" toolbar={false} urlSync={false} {...(p as object)} />
  </div>
);
const box = () => document.querySelector('.ui-dt-scroll') as HTMLElement;
const heads = () => [...document.querySelectorAll<HTMLElement>('.ui-dt-head > [data-col]')];
const settle = () => new Promise((r) => setTimeout(r, 120));

// The unit after each value, or in the heading.
const inName = cols.map((c) => (c.unit ? { ...c, label: `${c.label} ${c.unit}`, unit: undefined } : c)) as typeof cols;
test.each([
  ['the values', cols],
  ['the headings', inName],
])('four columns with the unit in %s fit a 287 px side panel, also while one is sorted, and no width changes', async (_, columns) => {
  render(table({ columns }));
  await settle();
  expect(box().scrollWidth).toBe(box().clientWidth);
  const widths = () => heads().map((h) => h.getBoundingClientRect().width);
  const before = widths();
  for (const name of ['溫度', '濕度', '用電']) {
    await userEvent.click(screen.getByRole('button', { name: new RegExp(name) }));
    await settle();
    expect(widths()).toEqual(before);
    const arrow = document.querySelector('.ui-dt-sort.is-on .ui-dt-arrow') as HTMLElement;
    expect(arrow.getBoundingClientRect().width).toBe(name === '用電' ? 8 : 10);
    // The last heading holds its arrow whole (ui check reads this as cut text).
    for (const h of heads().slice(-1)) expect(h.scrollWidth).toBe(h.clientWidth);
    const label = document.querySelector('.ui-dt-sort.is-on > span') as HTMLElement;
    expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
    // Right after the name; its own white space (2 px on each side) may lie over the name and the border.
    expect(arrow.getBoundingClientRect().left).toBeGreaterThanOrEqual(label.getBoundingClientRect().right - 2.5);
    expect(arrow.getBoundingClientRect().right).toBeLessThanOrEqual((arrow.closest('[data-col]') as HTMLElement).getBoundingClientRect().right + 2);
  }
});

test.each([
  [800, 6],
  [400, 0],
])('at %s px wide no border that drags covers a sort button (%s borders); text lines up with its heading', async (width, borders) => {
  render(table({ columns: [...cols, { key: 'id', label: '代號', width: 80 }, { key: 'id2', label: '第二個代號' }] as typeof cols }, width));
  await settle();
  const grips = [...document.querySelectorAll('.ui-dt-head .ui-col-resize')].map((g) => g.getBoundingClientRect()).filter((r) => r.width);
  expect(grips.length).toBe(borders);
  for (const b of document.querySelectorAll('.ui-dt-sort')) {
    const r = b.getBoundingClientRect();
    for (const g of grips) expect(r.left >= g.right - 0.5 || r.right <= g.left + 0.5).toBe(true);
  }
  for (const key of ['name', 'id']) {
    const [head, cell] = ['.ui-dt-head', '[data-rid="n1"]'].map(
      (s) => getComputedStyle(document.querySelector(`${s} [data-col="${key}"]`) as HTMLElement).paddingLeft,
    );
    expect(cell).toBe(head);
  }
});

test('cards={false}: no warning about names that phone cards cut', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const long = [cols[0], { ...cols[1], label: '目前的平均溫度值' }] as typeof cols;
  render(table({ columns: long }));
  await settle();
  expect(warn.mock.calls.flat().join(' ')).not.toContain('phone cards cut it off');
  render(table({ columns: long, cards: undefined }));
  await waitFor(() => expect(warn.mock.calls.flat().join(' ')).toContain('phone cards cut it off'));
  warn.mockRestore();
});

test('the ring of a focused row name lies outside its text and inside its cell', async () => {
  render(table({ value: 'n1', onChange: () => {} } as Partial<DataTableProps<R>>));
  await settle();
  const name = screen.getByRole('button', { name: '北列 1' });
  name.focus();
  await userEvent.keyboard('{Shift}');
  const st = getComputedStyle(name);
  expect(st.outlineStyle).toBe('solid');
  const out = parseFloat(st.outlineOffset) + parseFloat(st.outlineWidth);
  expect(parseFloat(st.outlineOffset)).toBeGreaterThan(0);
  const [n, c] = [name, name.closest('.ui-dt-cell') as HTMLElement].map((e) => e.getBoundingClientRect());
  expect(n.left - out).toBeGreaterThanOrEqual(c.left);
  expect(n.right + out).toBeLessThanOrEqual(c.right);
  expect(n.top - out).toBeGreaterThanOrEqual(c.top);
  expect(n.bottom + out).toBeLessThanOrEqual(c.bottom);
});

test('the line of columns is 28 px tall while its names fit on one line', async () => {
  render(table({ columns: cols.map((c, i) => (i ? { ...c, width: 110 } : c)) }));
  await waitFor(() => expect(document.querySelector('.ui-dt-beside-text')?.textContent).toContain('右邊還有'));
  expect((document.querySelector('.ui-dt-beside') as HTMLElement).offsetHeight).toBe(28);
});

test('rowPopup: a row’s button opens a dialog instead of being a toggle; its own long text ends in an ellipsis', async () => {
  const cut = {
    ...cols[0],
    render: (r: R) => (
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>{r.name + '很長的名稱'.repeat(8)}</span>
    ),
  };
  const props = { value: 'n1', onChange: () => {}, columns: [cut, ...cols.slice(1)] } as Partial<DataTableProps<R>>;
  const { rerender } = render(table(props));
  await settle();
  const btns = () => [...document.querySelectorAll<HTMLElement>('.ui-dt-rowpick')];
  expect(btns().map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false']);
  expect(btns()[0].getAttribute('aria-haspopup')).toBeNull();
  const cell = btns()[0].closest('.ui-dt-cell') as HTMLElement;
  expect(btns()[0].getBoundingClientRect().right).toBeLessThanOrEqual(cell.getBoundingClientRect().right - 6);
  expect((cell.closest('.ui-dt-row') as HTMLElement).offsetHeight).toBeLessThan(40);
  rerender(table({ ...props, rowPopup: 'dialog' } as Partial<DataTableProps<R>>));
  expect(btns().map((b) => [b.getAttribute('aria-pressed'), b.getAttribute('aria-haspopup'), b.getAttribute('aria-current')])).toEqual([
    [null, 'dialog', 'true'],
    [null, 'dialog', null],
    [null, 'dialog', null],
  ]);
});

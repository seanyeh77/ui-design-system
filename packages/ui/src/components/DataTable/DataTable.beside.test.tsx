import * as React from 'react';
import { beforeEach, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { DataTable } from '../../index';

// The line under a table that scrolls sideways: the columns not fully shown, and 「往左看」「往右看」.

beforeEach(() => page.viewport(1280, 800));

const cols = (n: number, width = 100) =>
  Array.from({ length: n }, (_, i) => ({ key: 'c' + i, label: '欄' + i, width, grow: 0, unit: i === 2 ? 'kW' : undefined }));
const row = Object.fromEntries([['id', '1'], ...Array.from({ length: 8 }, (_, i) => ['c' + i, 'x'])]);
const table = (p: { n?: number; box?: number; width?: number; sticky?: boolean; zoom?: number } = {}) => (
  <div style={{ width: p.box ?? 352, zoom: p.zoom }}>
    <DataTable label="表" rows={[row]} columns={cols(p.n ?? 5, p.width)} cards={false} toolbar={false} urlSync={false} stickyFirst={p.sticky ?? true} />
  </div>
);
const line = () => document.querySelector('.ui-dt-beside-text')?.textContent;
const box = () => document.querySelector('.ui-dt-scroll') as HTMLElement;

test.each([1, 1.5])('names the columns on each side; each press brings in one whole column (zoom %s)', async (zoom) => {
  const user = userEvent.setup();
  render(table({ zoom }));
  await waitFor(() => expect(line()).toBe('右邊還有 2 欄：欄3、欄4'));
  expect(screen.queryByRole('button', { name: '往左看' })).toBeNull();
  const right = screen.getByRole('button', { name: '往右看' });
  await user.click(right);
  await waitFor(() => expect(line()).toBe('左邊還有 1 欄：欄1；右邊還有 1 欄：欄4'));
  const head = document.querySelector('.ui-dt-head [data-col="c3"]') as HTMLElement;
  expect(head.getBoundingClientRect().right).toBeLessThanOrEqual(box().getBoundingClientRect().right);
  // At the end the button goes and the focus moves to the other one, which keeps its place.
  const place = screen.getByRole('button', { name: '往左看' }).getBoundingClientRect().left;
  await user.keyboard('{Enter}');
  await waitFor(() => expect(line()).toBe('左邊還有 2 欄：欄1、欄2 kW'));
  const left = screen.getByRole('button', { name: '往左看' });
  expect(document.activeElement).toBe(left);
  expect(left.getBoundingClientRect().left).toBe(place);
  expect(screen.queryByRole('button', { name: '往右看' })).toBeNull();
  await user.keyboard('{Enter}');
  await waitFor(() => expect(line()).toBe('左邊還有 1 欄：欄1；右邊還有 1 欄：欄4'));
});

test('follows free scrolling, counts a partly shown column, and does not take the focus', async () => {
  render(table());
  await waitFor(() => expect(line()).toContain('右邊還有 2 欄'));
  const height = (document.querySelector('.ui-dt') as HTMLElement).offsetHeight;
  box().scrollLeft = 30;
  await waitFor(() => expect(line()).toBe('左邊還有 1 欄：欄1；右邊還有 2 欄：欄3、欄4'));
  expect(document.activeElement).toBe(document.body);
  expect((document.querySelector('.ui-dt') as HTMLElement).offsetHeight).toBe(height);
});

test('the right edge fades only over a column that is cut, not over a whole one', async () => {
  render(table());
  const fade = () => getComputedStyle(document.querySelector('.ui-dt-scroller') as HTMLElement, '::after').opacity;
  // 352 px: three columns of 100 px and 50 px of the fourth.
  await waitFor(() => expect(fade()).toBe('1'));
  await userEvent.click(screen.getByRole('button', { name: '往右看' }));
  await waitFor(() => expect(fade()).toBe('0'));
  expect(line()).toContain('右邊還有 1 欄');
  box().scrollLeft = 20;
  await waitFor(() => expect(fade()).toBe('1'));
});

test('without stickyFirst the first column counts too; over three columns the first two are named', async () => {
  render(table({ n: 8, sticky: false }));
  await waitFor(() => expect(line()).toBe('右邊還有 5 欄：欄3、欄4 等'));
  box().scrollLeft = 1000;
  await waitFor(() => expect(line()).toBe('左邊還有 5 欄：欄0、欄1 等'));
});

test('a column wider than the box is read a box at a time, to its end', async () => {
  const user = userEvent.setup();
  render(table({ n: 2, width: 900, sticky: false }));
  await waitFor(() => expect(line()).toContain('右邊還有 2 欄'));
  for (let i = 0; i < 10 && screen.queryByRole('button', { name: '往右看' }); i++) {
    const was = box().scrollLeft;
    await user.click(screen.getByRole('button', { name: '往右看' }));
    expect(box().scrollLeft).toBeGreaterThan(was);
    expect(box().scrollLeft - was).toBeLessThanOrEqual(box().clientWidth);
    await new Promise((r) => setTimeout(r, 60));
  }
  expect(screen.queryByRole('button', { name: '往右看' })).toBeNull();
});

test('no line when every column fits', async () => {
  render(table({ n: 3 }));
  await new Promise((r) => setTimeout(r, 80));
  expect(line()).toBeUndefined();
});

const nums = (keys: string[], extra: object = {}) => keys.map((key) => ({ key, label: key, numeric: true, width: 70, ...extra }));
const NROWS = [{ id: '1', name: '北列 1', a: 105.5, b: 22, c: 3, d: 4, e: 5, note: '文字' }];
const numbers = (width: number, p: object = {}) => (
  <div style={{ width }}>
    <DataTable
      label="數字"
      rows={NROWS}
      columns={[{ key: 'name', label: '區域', width: 80 }, ...nums(['a', 'b', 'c', 'd', 'e'])] as never}
      cards={false}
      stickyFirst
      toolbar={false}
      urlSync={false}
      {...p}
    />
  </div>
);
/** Columns with one part in view and one part out of it. */
const partly = () => {
  const b = box().getBoundingClientRect();
  const [first, ...rest] = [...box().querySelectorAll('.ui-dt-head > [data-col]')].map((e) => e.getBoundingClientRect());
  const to = b.left + 1 + box().clientWidth;
  return rest.filter((r) => (r.left < first.right - 1 && r.right > first.right + 1) || (r.left < to - 1 && r.right > to + 1)).length;
};
const settle = (ms = 150) => new Promise((r) => setTimeout(r, ms));
const drawn = (key: string) => getComputedStyle(document.querySelector(`[data-rid] [data-col="${key}"]`) as HTMLElement).color !== 'rgba(0, 0, 0, 0)';

test.each([230, 251, 287, 333, 402])('number columns past a sticky first one: whole wherever the scroll rests (%s px)', async (width) => {
  render(numbers(width));
  await settle();
  expect(box().scrollWidth).toBeGreaterThan(box().clientWidth);
  for (const x of [0, 45, 130, 1000]) {
    box().scrollLeft = x;
    await settle(60);
    expect(partly()).toBe(0);
    expect(drawn('a')).toBe(true);
  }
});

test('columns that fit keep their own widths and do not snap', async () => {
  render(numbers(700));
  await settle();
  expect(box().classList.contains('is-snap')).toBe(false);
  expect(line()).toBeUndefined();
});

test('columns that cannot line up: a number not fully in view is not drawn, its heading and text columns are', async () => {
  render(
    numbers(287, {
      columns: [{ key: 'name', label: '區域', width: 80 }, ...nums(['a', 'b', 'c']), { key: 'note', label: '說明', width: 90 }],
      totals: { c: 'sum' },
    }),
  );
  await settle();
  expect(box().classList.contains('is-snap')).toBe(false);
  // 285 px: 80 + 70 + 70 and a part of c.
  expect(partly()).toBe(1);
  expect([drawn('a'), drawn('b'), drawn('c'), drawn('note')]).toEqual([true, true, false, true]);
  expect(getComputedStyle(document.querySelector('.ui-dt-head [data-col="c"]') as HTMLElement).color).not.toBe('rgba(0, 0, 0, 0)');
  expect(getComputedStyle(document.querySelector('.ui-dt-total [data-col="c"]') as HTMLElement).color).toBe('rgba(0, 0, 0, 0)');
  // Still in the page for screen readers.
  expect(document.querySelector('[data-rid] [data-col="c"]')?.textContent).toBe('3');
  await userEvent.click(screen.getByRole('button', { name: '往右看' }));
  await waitFor(() => expect(drawn('c')).toBe(true));
  expect(drawn('a')).toBe(false);
});

test('a number column wider than the box is drawn: it is never fully in view', async () => {
  render(numbers(200, { columns: [{ key: 'name', label: '區域', width: 80 }, ...nums(['a', 'b'], { width: 300 })] }));
  await settle();
  expect(drawn('a')).toBe(true);
});

test('one width for all would show fewer columns: each keeps its own, and those in view first fill the box', async () => {
  render(numbers(287, { columns: [{ key: 'name', label: '區域', width: 80 }, ...nums(['a', 'b']), ...nums(['c'], { width: 150 })] }));
  await settle();
  expect(box().classList.contains('is-snap')).toBe(false);
  expect(partly()).toBe(0);
  const right = (key: string) => (document.querySelector(`.ui-dt-head [data-col="${key}"]`) as HTMLElement).getBoundingClientRect().right;
  expect(Math.abs(right('b') - (box().getBoundingClientRect().left + 1 + box().clientWidth))).toBeLessThan(1);
  expect([drawn('a'), drawn('b'), drawn('c')]).toEqual([true, true, false]);
  await userEvent.click(screen.getByRole('button', { name: '往右看' }));
  await waitFor(() => expect(drawn('c')).toBe(true));
  expect(drawn('a')).toBe(false);
});

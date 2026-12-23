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

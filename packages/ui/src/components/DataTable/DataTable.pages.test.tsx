import * as React from 'react';
import { expect, test } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { Card, DataTable } from '../../index';
import { pageList } from './Pages';

const rowsOf = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i, name: `第 ${i + 1} 項` }));
const Table = ({ width, rows = 3000, ...p }: { width: number; rows?: number; partial?: boolean }) => (
  <div style={{ width }}>
    <DataTable label="交易" rows={rowsOf(rows)} columns={[{ key: 'name', label: '名稱' }]} pageSize={25} urlSync={false} {...p} />
  </div>
);
const nav = () => screen.getByRole('navigation', { name: '分頁' });
const current = () => nav().querySelector('[aria-current="page"]')?.textContent;

test('pageList: n places, the current page and both ends always in it, in order', () => {
  for (const pages of [2, 5, 6, 12, 120])
    for (const n of [5, 6, 7, 8, 9])
      for (let now = 0; now < pages; now++) {
        const list = pageList(pages, now, n);
        expect(list).toHaveLength(Math.min(n, pages));
        const nums = list.filter((x) => x >= 0);
        expect(nums).toEqual([...new Set(nums)].sort((a, b) => a - b));
        for (const must of [0, now, pages - 1]) expect(nums).toContain(must);
        // The neighbours are one press away: a number, or the arrows beside the list.
        list.forEach((x, i) => x < 0 && expect(list[i + 1] - list[i - 1]).toBeGreaterThan(1));
      }
});

test.each([240, 330, 412, 1000])('120 pages at %s px: nothing is cut off, and any page can be reached', async (width) => {
  render(<Table width={width} />);
  const box = nav().parentElement as HTMLElement;
  const inside = () => {
    const to = box.getBoundingClientRect().right + 0.5;
    for (const b of nav().querySelectorAll('button')) expect(b.getBoundingClientRect().right).toBeLessThanOrEqual(to);
    expect(new Set([...nav().querySelectorAll('button')].map((b) => Math.round(b.getBoundingClientRect().top))).size).toBe(1);
  };
  inside();
  const user = userEvent.setup();
  await user.click(within(nav()).getByRole('button', { name: /前往其他頁/ }));
  const field = await screen.findByRole('textbox', { name: '前往第幾頁' });
  await waitFor(() => expect(document.activeElement).toBe(field));
  await user.type(field, '121{Enter}');
  expect(screen.getByText('請輸入 1 至 120 的整數')).toBeTruthy();
  await user.clear(field);
  await user.type(field, '118{Enter}');
  await waitFor(() => expect(screen.queryByRole('textbox', { name: '前往第幾頁' })).toBeNull());
  expect(screen.getByText('第 2926 項')).toBeTruthy();
  inside();
  // Focus stays in the page numbers, also when the 「…」 that was pressed is gone.
  await waitFor(() => expect(nav().contains(document.activeElement)).toBe(true));
  await user.click(screen.getByRole('button', { name: '下一頁' }));
  await user.click(screen.getByRole('button', { name: '下一頁' }));
  expect((screen.getByRole('button', { name: '下一頁' }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.getByText('第 3000 項')).toBeTruthy();
  inside();
});

test('few pages: every number, as before', async () => {
  render(<Table width={600} rows={150} />);
  expect([...nav().querySelectorAll('button')].map((b) => b.textContent).join('')).toBe('123456');
  await userEvent.click(within(nav()).getByRole('button', { name: '6' }));
  expect(current()).toBe('6');
});

test('partial: the counts say how many are loaded, not a total', () => {
  const { rerender } = render(<Table width={600} rows={200} partial />);
  expect(document.querySelector('.ui-dt-range')?.textContent).toBe('第 1 至 25 筆，已載入 200 筆');
  rerender(<Table width={600} rows={200} />);
  expect(document.querySelector('.ui-dt-range')?.textContent).toBe('第 1 至 25 筆，共 200 筆');
});

test('in a Card without padding: the page numbers stay inside its 16 px, also with two and three digits', () => {
  for (const pages of [7, 12, 120])
    for (let width = 260; width <= 460; width += 10) {
      const { container, unmount } = render(
        <div style={{ width }}>
          <Card padding={false}>
            <DataTable label="交易" rows={rowsOf(pages * 25)} columns={[{ key: 'name', label: '名稱' }]} pageSize={25} urlSync={false} />
          </Card>
        </div>,
      );
      const last = within(nav()).queryByRole('button', { name: String(pages) });
      if (last) fireEvent.click(last);
      const card = (container.querySelector('.ui-card') as HTMLElement).getBoundingClientRect();
      const next = within(nav()).getByRole('button', { name: '下一頁' }).getBoundingClientRect();
      expect(next.right, `${pages} pages, ${width} px`).toBeLessThanOrEqual(card.right - 16 + 0.5);
      unmount();
    }
});

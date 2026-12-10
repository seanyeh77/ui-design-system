// Row details (SeanYeh: 「R1 O1」): short label and value pairs under a row, in the same look as a long column's
// details; several rows open at once; cards open them with 「顯示細節」.
import { expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import { page, userEvent } from 'vitest/browser';
import { DataTable, type DataTableColumn } from '../../index';

type Case = { id: string; name: string; result: string; ms: number; want?: string; got?: string };
const ROWS: Case[] = [
  { id: '1', name: '測資 #1', result: '通過', ms: 40 },
  { id: '2', name: '測資 #2', result: '答案錯誤', ms: 20, want: '-2147483648', got: '2147483648' },
  { id: '3', name: '測資 #3', result: '超時', ms: 2000, want: '42', got: '無輸出' },
];
const COLS: DataTableColumn<Case>[] = [
  { key: 'name', label: '測資' },
  { key: 'result', label: '結果' },
  { key: 'ms', label: '耗時', numeric: true, unit: 'ms' },
];
const details = (r: Case) =>
  r.want
    ? [
        { label: '預期', value: r.want },
        { label: '你的輸出', value: r.got },
      ]
    : null;

test('details: a caret on rows that have them, a click opens them under the row, several stay open', async () => {
  await page.viewport(1280, 800);
  const { container } = render(<DataTable label="測資結果" urlSync={false} rows={ROWS} columns={COLS} details={details} />);
  const rows = [...container.querySelectorAll<HTMLElement>('.ui-dt-body .ui-dt-row')];
  // The first row has no details: its caret cell stays (the columns line up) but holds no button.
  expect(rows[0].querySelector('.ui-dt-exp')).not.toBeNull();
  expect(rows[0].querySelector('.ui-dt-exp-btn')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: '展開 測資 #2' }));
  const open = container.querySelector('.ui-dt-detail') as HTMLElement;
  expect(open.textContent).toContain('預期');
  expect(open.textContent).toContain('-2147483648');
  expect(open.previousElementSibling).toBe(rows[1]);
  // A click on the row itself opens the next one; the first stays open.
  await userEvent.click(rows[2].querySelector('[data-col="result"]') as HTMLElement);
  expect(container.querySelectorAll('.ui-dt-detail')).toHaveLength(2);
  expect(screen.getByRole('button', { name: '收合 測資 #2' }).getAttribute('aria-expanded')).toBe('true');
  // A click on the first row (no details) opens nothing.
  await userEvent.click(rows[0].querySelector('[data-col="result"]') as HTMLElement);
  expect(container.querySelectorAll('.ui-dt-detail')).toHaveLength(2);
});

test('details in cards: 「顯示細節」 under the fields opens and closes them', async () => {
  await page.viewport(390, 800);
  const { container } = render(<DataTable label="測資結果" urlSync={false} rows={ROWS} columns={COLS} details={details} />);
  expect(container.querySelector('.ui-dt')?.classList.contains('is-cards')).toBe(true);
  expect(container.querySelector('.ui-dt-exp')).toBeNull();
  const more = screen.getAllByRole('button', { name: '顯示細節' });
  expect(more).toHaveLength(2);
  await userEvent.click(more[0]);
  const shown = container.querySelector('.ui-dt-carddetail .ui-dt-detail-cell') as HTMLElement;
  expect(shown.textContent).toContain('你的輸出');
  expect(screen.getByRole('button', { name: '收合' }).getAttribute('aria-expanded')).toBe('true');
  await userEvent.click(screen.getByRole('button', { name: '收合' }));
  expect(container.querySelector('.ui-dt-carddetail .ui-dt-detail-cell')).toBeNull();
});

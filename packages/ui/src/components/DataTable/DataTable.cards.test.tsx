// Kura's phone cards: a number column as the title, the status and 「⋯」 on lines of their own, and phoneSecondary
// shown under secondary instead of in its place.
import * as React from 'react';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { render } from '@testing-library/react';
import { page } from 'vitest/browser';
import { Badge, DataTable, IconButton } from '../../index';

const warned: string[] = [];
const realWarn = console.warn;
beforeAll(() => {
  console.warn = (...a: unknown[]) => void warned.push(a.map(String).join(' '));
});
afterAll(() => {
  console.warn = realWarn;
});

type Tx = { id: number; ord: number; name: string; account: string; amount: number; on: boolean };
const ROWS: Tx[] = [
  { id: 1, ord: 1, name: '全聯福利中心', account: '玉山信用卡', amount: 1280, on: true },
  { id: 2, ord: 2, name: 'Uber 車資', account: '台新帳戶', amount: 360, on: false },
];
const top = (el: Element | null) => Math.round((el as Element).getBoundingClientRect().top);

test('phone card: a number first column is not the title; status and the single 「⋯」 share the title row', async () => {
  await page.viewport(390, 844);
  const { container } = render(
    <DataTable
      label="規則"
      urlSync={false}
      rows={ROWS}
      rowActions={(r) => <IconButton icon="dots-three" label={`更多：${r.name}`} />}
      columns={[
        { key: 'ord', label: '順序', numeric: true },
        { key: 'name', label: '條件', secondary: (r) => r.account, phoneSecondary: (r) => `${r.account} · 第 ${r.ord} 條` },
        { key: 'amount', label: '金額', format: 'money' },
        { key: 'on', label: '狀態', mobile: 'status', render: (r) => <Badge tone={r.on ? 'success' : undefined}>{r.on ? '啟用' : '停用'}</Badge> },
      ]}
    />,
  );
  const card = container.querySelector('.ui-dt-body .ui-dt-row') as HTMLElement;
  const title = card.querySelector('.ui-dt-cell.is-m-title') as HTMLElement;
  expect(title.dataset.col).toBe('name');
  // The number became a field of the card.
  expect(card.querySelector('[data-col="ord"]')?.classList.contains('is-m-title')).toBe(false);
  expect(top(card.querySelector('.is-m-status'))).toBe(top(title));
  expect(top(card.querySelector('.ui-dt-acts'))).toBe(top(title));
  // phoneSecondary in place of secondary: the account once.
  const subs = [...title.querySelectorAll<HTMLElement>('.ui-dt-sub')].filter((s) => getComputedStyle(s).display !== 'none');
  expect(subs.map((s) => s.textContent)).toEqual(['玉山信用卡 · 第 1 條']);
  // Desktop: secondary only.
  await page.viewport(1280, 800);
  await expect
    .poll(() => [...title.querySelectorAll<HTMLElement>('.ui-dt-sub')].filter((s) => getComputedStyle(s).display !== 'none').map((s) => s.textContent))
    .toEqual(['玉山信用卡']);
});

test('development warns when phoneSecondary repeats a field the card shows', async () => {
  await page.viewport(390, 844);
  render(
    <DataTable
      label="交易"
      urlSync={false}
      rows={ROWS}
      columns={[
        { key: 'name', label: '商家', phoneSecondary: (r) => `${r.account} · 1/2` },
        { key: 'account', label: '帳戶' },
      ]}
    />,
  );
  expect(warned.some((w) => w.includes('repeats 「帳戶」') && w.includes("mobile: 'hide'"))).toBe(true);
  await page.viewport(1280, 800);
});

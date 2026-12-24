// Kura's rules table: five columns in a 600 px settings area squeezed the main text to two or three characters a line.
import * as React from 'react';
import { expect, test } from 'vitest';
import { render } from '@testing-library/react';
import { page } from 'vitest/browser';
import { Badge, DataTable, IconButton, Tag } from '../../index';

type Rule = { id: number; ord: number; when: string; to: string; n: number; on: boolean };
const RULES: Rule[] = [
  { id: 1, ord: 1, when: '商家名稱包含「全聯福利中心」或「家樂福」', to: '居家 · 日用品', n: 42, on: true },
  { id: 2, ord: 2, when: '描述包含 Uber 且金額小於一千元', to: '交通', n: 17, on: true },
  { id: 3, ord: 3, when: '金額大於一萬元的單筆交易', to: '大額支出', n: 3, on: false },
];
const table = (width: number) => (
  <div style={{ width }}>
    <DataTable
      label="分類規則"
      urlSync={false}
      rows={RULES}
      rowActions={() => (
        <>
          <IconButton icon="pencil-simple" label="編輯" />
          <IconButton icon="trash" label="刪除" />
        </>
      )}
      columns={[
        { key: 'ord', label: '順序', numeric: true },
        { key: 'when', label: '條件', secondary: (r) => (r.n > 20 ? <Tag>常用規則：每月自動套用超過二十筆交易</Tag> : null) },
        { key: 'to', label: '分類為' },
        { key: 'n', label: '已套用', numeric: true, unit: '筆' },
        { key: 'on', label: '狀態', mobile: 'status', render: (r) => <Badge tone={r.on ? 'success' : undefined}>{r.on ? '啟用' : '停用'}</Badge> },
      ]}
    />
  </div>
);

test('a 600 px container too narrow for five columns: the table turns into cards by its own width, not the screen', async () => {
  await page.viewport(1280, 800);
  const { container } = render(table(600));
  const dt = container.querySelector('.ui-dt') as HTMLElement;
  await expect.poll(() => dt.classList.contains('is-cards')).toBe(true);
  // Cards: no heading row, each row a card with its title on top.
  await expect.poll(() => getComputedStyle(dt.querySelector('.ui-dt-head') as Element).display).toBe('none');
});

test('wide enough: a table whose main text column keeps at least 200 px (about 12 characters a line)', async () => {
  await page.viewport(1280, 800);
  const { container } = render(table(900));
  const dt = container.querySelector('.ui-dt') as HTMLElement;
  await new Promise((r) => setTimeout(r, 200));
  expect(dt.classList.contains('is-cards')).toBe(false);
  const main = dt.querySelector('.ui-dt-head [data-col="when"]') as HTMLElement;
  expect(main.getBoundingClientRect().width).toBeGreaterThanOrEqual(200);
});

test('a wide data table on a desktop (over 960 px) keeps its columns and scrolls sideways instead of turning into cards', async () => {
  await page.viewport(1280, 800);
  const many = Array.from({ length: 12 }, (_, i) => ({ key: 'c' + i, label: '欄' + i, numeric: true }));
  const { container } = render(
    <div style={{ width: 1000 }}>
      <DataTable
        label="寬表"
        urlSync={false}
        rows={[Object.fromEntries([['id', 1], ...many.map((c) => [c.key, 1234567])])]}
        columns={[{ key: 'id', label: '名稱' }, ...many]}
      />
    </div>,
  );
  await new Promise((r) => setTimeout(r, 200));
  expect((container.querySelector('.ui-dt') as HTMLElement).classList.contains('is-cards')).toBe(false);
});

test('a Tag in the secondary line wraps instead of being cut', async () => {
  await page.viewport(1280, 800);
  const { container } = render(table(900));
  await new Promise((r) => setTimeout(r, 200));
  const sub = [...container.querySelectorAll<HTMLElement>('.ui-dt-body .ui-dt-sub')].find((s) => s.textContent?.includes('常用規則')) as HTMLElement;
  expect(sub.scrollWidth).toBeLessThanOrEqual(sub.clientWidth + 1);
  expect(getComputedStyle(sub).whiteSpace).toBe('normal');
});

test('digits that get wider when their font loads late: the column is measured again, no figure runs past its cell', async () => {
  const { container } = render(
    <div style={{ width: 900 }}>
      <style>{'.late .ui-dt-cell.is-num { letter-spacing: 0.1em }'}</style>
      <DataTable
        label="交易"
        urlSync={false}
        rows={[
          { id: 1, name: '薪資', amount: 68000 },
          { id: 2, name: '咖啡', amount: -320 },
        ]}
        columns={[
          { key: 'name', label: '說明' },
          { key: 'amount', label: '金額', format: 'money', currency: 'TWD', sign: 'money' },
        ]}
      />
    </div>,
  );
  await document.fonts.ready;
  await new Promise((r) => setTimeout(r, 100));
  const cell = () => [...container.querySelectorAll<HTMLElement>('.ui-dt-body .ui-dt-cell.is-num')][0];
  const past = () => {
    const c = cell();
    const to = c.getBoundingClientRect().right - parseFloat(getComputedStyle(c).paddingRight);
    return (c.querySelector('.ui-change') as HTMLElement).getBoundingClientRect().right - to;
  };
  expect(past()).toBeLessThanOrEqual(1);
  container.firstElementChild?.classList.add('late');
  expect(past()).toBeGreaterThan(1);
  document.fonts.dispatchEvent(new Event('loadingdone'));
  await expect.poll(past).toBeLessThanOrEqual(1);
});

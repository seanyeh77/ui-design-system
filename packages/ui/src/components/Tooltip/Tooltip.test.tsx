import * as React from 'react';
import { expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { DataTable, Tooltip } from '../../index';

const LONG = '找不到 child.c，完整路徑應為 src/ibmon/child.c:86，請改成完整路徑後重新執行檢查';
const tips = () => document.querySelectorAll('.ui-tooltip').length;

test('Tab through cut-off cells fast: one Tooltip at a time, closed once focus leaves', async () => {
  await page.viewport(1280, 800);
  const rows = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id + '.c', text: id + LONG }));
  render(
    <React.StrictMode>
      <div style={{ width: 520 }}>
        <DataTable
          columns={[
            { key: 'name', label: '名稱' },
            { key: 'text', label: '說明', long: true },
          ]}
          rows={rows}
          urlSync={false}
          search={false}
        />
      </div>
      <button type="button">after</button>
    </React.StrictMode>,
  );
  await waitFor(() => expect(document.querySelectorAll('.ui-dt-long.is-cut').length).toBe(4));
  const user = userEvent.setup();
  const seen: number[] = [];
  for (let i = 0; i < 12; i++) {
    await user.tab();
    await new Promise((r) => setTimeout(r, 30));
    seen.push(tips());
  }
  expect(Math.max(...seen)).toBeLessThanOrEqual(1);
  // Focus leaves the table: nothing stays open.
  while (document.activeElement?.textContent !== 'after') await user.tab();
  await waitFor(() => expect(tips()).toBe(0));
});

test('Tab to a trigger that has to scroll into view: its Tooltip stays; a later scroll closes it', async () => {
  const { container } = render(
    <div data-testid="box" style={{ height: 80, overflow: 'auto', marginTop: 100 }}>
      <div style={{ height: 300 }} />
      <Tooltip label="整個名稱">
        <button type="button">名稱</button>
      </Tooltip>
      <div style={{ height: 300 }} />
    </div>,
  );
  const box = container.firstElementChild as HTMLElement;
  // The scroll event comes after the focus, as with a real Tab.
  container.querySelector('button')?.focus();
  await expect.poll(() => box.scrollTop).toBeGreaterThan(0);
  await new Promise((r) => setTimeout(r, 200));
  expect(document.querySelector('.ui-tooltip')?.textContent).toBe('整個名稱');
  box.scrollTop += 5;
  await expect.poll(() => document.querySelector('.ui-tooltip')).toBeNull();
});

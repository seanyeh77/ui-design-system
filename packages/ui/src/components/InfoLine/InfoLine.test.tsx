import { expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from '@testing-library/react';
import { DataTable, InfoLine } from '../../index';

test('parts joined by a drawn dot (a hidden 「，」); after a full-width 「）」 the dot is tight; empty parts left out', () => {
  const { container } = render(<InfoLine items={['2026/11/04（三）', '0050', null, '', '120 股', false]} />);
  expect(container.textContent).toBe('2026/11/04（三）， 0050， 120 股');
  const dots = [...container.querySelectorAll('.ui-infoline-sep .ui-sepdot')];
  expect(dots.map((d) => d.classList.contains('is-tight'))).toEqual([true, false]);
});

test('a part never breaks inside, and no line starts with the dot', async () => {
  await page.viewport(1280, 800);
  const { container } = render(
    <div style={{ width: 150, fontSize: 16 }}>
      <InfoLine items={['2026/11/04（三）', '國泰永續高股息', '1,200 股']} />
    </div>,
  );
  for (const part of container.querySelectorAll<HTMLElement>('.ui-infoline-part')) {
    // On one line: every box of the part (its text and its separator) has the same top.
    const tops = new Set([...part.getClientRects()].map((r) => Math.round(r.top)));
    expect(tops.size, part.textContent ?? '').toBe(1);
  }
  const seps = [...container.querySelectorAll<HTMLElement>('.ui-infoline-sep')];
  const parts = [...container.querySelectorAll<HTMLElement>('.ui-infoline-part')];
  // Each separator sits on the line of the part before it.
  seps.forEach((s, i) => expect(Math.abs(s.getBoundingClientRect().top - parts[i].getBoundingClientRect().top)).toBeLessThanOrEqual(1));
});

test('DataTable phoneSecondary: a line under the cell on phone cards only; desktop rows keep their height', async () => {
  const table = (
    <DataTable
      label="交易"
      urlSync={false}
      rows={[{ id: 'a', name: '買進 0050', date: '2026/11/04', qty: 120 }]}
      columns={[
        { key: 'name', label: '交易', phoneSecondary: (r) => <InfoLine items={[r.date, r.qty + ' 股']} /> },
        { key: 'date', label: '日期', mobile: 'hide' },
        { key: 'qty', label: '股數', numeric: true, unit: '股', mobile: 'hide' },
      ]}
    />
  );
  await page.viewport(1280, 800);
  const desk = render(table);
  const sub = desk.container.querySelector<HTMLElement>('.ui-dt-sub.is-phone') as HTMLElement;
  expect(getComputedStyle(sub).display).toBe('none');
  const row = desk.container.querySelector<HTMLElement>('.ui-dt-body .ui-dt-row') as HTMLElement;
  expect(Math.round(row.getBoundingClientRect().height)).toBe(48);
  desk.unmount();
  await page.viewport(390, 844);
  const phone = render(table);
  const line = phone.container.querySelector<HTMLElement>('.ui-dt-sub.is-phone') as HTMLElement;
  await expect.poll(() => getComputedStyle(line).display).toBe('block');
  expect(line.textContent).toBe('2026/11/04， 120 股');
  expect(line.querySelector('.ui-sepdot')).not.toBeNull();
  await page.viewport(1280, 800);
});

test('the same room on both sides of the dot', async () => {
  await page.viewport(1280, 800);
  const { container } = render(
    <div style={{ fontSize: 16 }}>
      <InfoLine items={[<b key="a">5 關</b>, <b key="b">約 6 小時</b>]} />
    </div>,
  );
  const [a, b] = [...container.querySelectorAll('b')].map((x) => x.getBoundingClientRect());
  const dot = (container.querySelector('.ui-sepdot') as HTMLElement).getBoundingClientRect();
  expect(Math.abs(dot.left - a.right - (b.left - dot.right))).toBeLessThanOrEqual(1);
});

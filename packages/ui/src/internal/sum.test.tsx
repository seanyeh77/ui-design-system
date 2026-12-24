import { expect, test } from 'vitest';
import { render } from '@testing-library/react';
import { DataTable, DonutChart, StatEquation } from '../index';
import { sumOf } from './sum';

const CENTS = [81765.26, 1719.65, 46366.59];

test('sumOf: cents add up exactly, also over many rows and with signs', () => {
  expect(sumOf(CENTS)).toBe(129851.5);
  expect(sumOf(Array(100000).fill(0.1))).toBe(10000);
  expect(sumOf([0.3, -0.1, -0.2])).toBe(0);
  expect(sumOf([])).toBe(0);
  expect(sumOf([1, Infinity])).toBe(Infinity);
});

test('a total of exactly .50 rounds up in the donut, the table and the equation', () => {
  const rows = CENTS.map((value, i) => ({ id: String(i), label: `帳戶 ${i}`, value }));
  const { container } = render(
    <>
      <DonutChart label="資產" currency="TWD" data={rows} />
      <DataTable
        label="明細"
        rows={rows}
        columns={[
          { key: 'label', label: '帳戶' },
          { key: 'value', label: '市值', numeric: true, decimals: 0 },
        ]}
        totals={{ value: 'sum' }}
      />
      <StatEquation label="總資產" format="money" currency="TWD" terms={rows.map((r) => ({ label: r.label, value: r.value }))} />
    </>,
  );
  expect(container.querySelector('.ui-donut-total')?.textContent).toContain('129,852');
  expect(container.querySelector('.ui-dt-qty')?.closest('[role="row"]')?.textContent).toContain('129,852');
  expect(container.textContent).not.toContain('129,851');
});

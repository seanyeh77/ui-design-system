import { expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render, screen } from '@testing-library/react';
import { BarChart } from '../../index';
import { axisTicks } from '../../internal/chart';

test('axis ticks: steps of 1, 2 or 5 times a power of ten, the top close to the largest value', () => {
  expect(axisTicks(0, 1_280_000)).toEqual([0, 500_000, 1_000_000, 1_500_000]);
  expect(axisTicks(0, 42)).toEqual([0, 10, 20, 30, 40, 50]);
  expect(axisTicks(0, 3)).toEqual([0, 1, 2, 3]);
  // never 12.5 or 37.5
  for (const max of [7, 37, 150, 333, 9_999]) expect(axisTicks(0, max).every((t) => Number.isInteger(t))).toBe(true);
  // a given top the steps do not divide: 4 equal steps
  expect(axisTicks(22, 26.4, { top: 30, dec: 1 })).toEqual([22, 24, 26, 28, 30]);
});

test('large values: the y labels fit inside the chart; compact writes 萬; the unit is above the axis', async () => {
  await page.viewport(390, 800);
  const data = [
    { label: '北區', value: 1_280_000 },
    { label: '南區', value: 640_000 },
  ];
  const a = render(
    <div style={{ width: 300, padding: 0 }}>
      <BarChart label="請求數" unit="次" data={data} />
    </div>,
  );
  const box = (a.container.firstElementChild as HTMLElement).getBoundingClientRect();
  const ticks = [...a.container.querySelectorAll('.ui-chart-tick')];
  expect(ticks.map((t) => t.textContent)).toEqual(['0', '500,000', '1,000,000', '1,500,000']);
  for (const t of ticks) expect(t.getBoundingClientRect().left).toBeGreaterThanOrEqual(box.left);
  expect(a.container.querySelector('.ui-chart-axisunit')?.textContent).toBe('次');
  // the values are in a table for screen readers
  expect(screen.getByRole('table', { name: '請求數' })).toBeTruthy();
  expect(screen.getByRole('application', { name: '請求數' })).toBeTruthy();
  a.unmount();
  const b = render(<BarChart label="請求數" unit="次" format="compact" data={data} />);
  expect([...b.container.querySelectorAll('.ui-chart-tick')].map((t) => t.textContent)).toEqual(['0', '50\u00a0萬', '100\u00a0萬', '150\u00a0萬']);
  await page.viewport(1280, 900);
});

test('series side by side: one bar per series in each category, the colors in order, a legend and a table column each', () => {
  const { container } = render(
    <BarChart
      label="每月收支"
      labels={['9 月', '10 月', '11 月']}
      series={[
        { name: '收入', values: [52000, 54000, 53000] },
        { name: '支出', values: [41000, 48000, 39000] },
      ]}
    />,
  );
  const slot = container.querySelectorAll('.ui-bar-slot')[0];
  const bars = [...slot.querySelectorAll<HTMLElement>('.ui-bar')];
  expect(bars.length).toBe(2);
  expect(bars.map((b) => b.style.background)).toEqual(['var(--chart-1)', 'var(--chart-2)']);
  expect(bars[1].getBoundingClientRect().left).toBeGreaterThan(bars[0].getBoundingClientRect().left);
  expect(container.querySelector('.ui-chart-legend')?.textContent).toBe('收入支出');
  expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['項目', '收入', '支出']);
});

test('stacked: segments one on another from 0; a negative value goes below the axis', () => {
  const { container } = render(
    <BarChart
      label="每月支出"
      stacked
      labels={['10 月']}
      series={[
        { name: '餐飲', values: [12000] },
        { name: '居住', values: [18000] },
        { name: '退款', values: [-3000] },
      ]}
    />,
  );
  // Positions in % of the plot (the bars grow in with a transform, so their boxes are measured from the styles).
  const pct = (e: HTMLElement) => [parseFloat(e.style.bottom), parseFloat(e.style.bottom) + parseFloat(e.style.height)];
  const [a, b, c] = [...container.querySelectorAll<HTMLElement>('.ui-bar')].map(pct);
  const axis = parseFloat((container.querySelector('.ui-bars-grid.is-axis') as HTMLElement).style.bottom);
  expect(a[0]).toBeCloseTo(axis);
  expect(b[0]).toBeCloseTo(a[1]);
  expect(c[1]).toBeCloseTo(axis);
  expect(c[0]).toBeLessThan(axis);
});

test('a line over the bars (may be negative) and signColors on one series', () => {
  const { container } = render(
    <BarChart
      label="每月結餘"
      signColors="money"
      data={[
        { label: '9 月', value: 11000 },
        { label: '10 月', value: -4000 },
      ]}
      line={{ name: '累計', values: [11000, 7000] }}
    />,
  );
  const bars = [...container.querySelectorAll<HTMLElement>('.ui-bar')];
  expect(bars.map((b) => b.style.background)).toEqual(['var(--income)', 'var(--expense)']);
  expect(container.querySelector('.ui-bars-line polyline')?.getAttribute('points')?.split(' ').length).toBe(2);
  expect(container.querySelectorAll('.ui-bars-dot').length).toBe(2);
});

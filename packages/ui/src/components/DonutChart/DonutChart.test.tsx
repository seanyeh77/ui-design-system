import { expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { act, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import * as React from 'react';
import { DonutChart } from '../../index';
import { donutParts } from './DonutChart';

const SPEND = [
  { label: '餐飲', value: 12800 },
  { label: '居住', value: 18000 },
  { label: '交通', value: 3200 },
  { label: '購物', value: 5400 },
  { label: '娛樂', value: 2600 },
  { label: '醫療', value: 1200 },
  { label: '教育', value: 3000 },
  { label: '保險', value: 2000 },
];

test('over seven parts: the first six and 「其他」 (the rest summed) in chart-4; slices in chart-1, 2, 3, 5, 6, 7', () => {
  const parts = donutParts(SPEND);
  expect(parts.map((p) => p.label)).toEqual(['餐飲', '居住', '交通', '購物', '娛樂', '醫療', '其他']);
  expect(parts[6].value).toBe(5000);
  expect(parts.map((p) => p.color)).toEqual([
    'var(--chart-1)',
    'var(--chart-2)',
    'var(--chart-3)',
    'var(--chart-5)',
    'var(--chart-6)',
    'var(--chart-7)',
    'var(--chart-4)',
  ]);
  expect(donutParts(SPEND.slice(0, 7)).map((p) => p.label)).toEqual(SPEND.slice(0, 7).map((d) => d.label));
});

test('seven named parts: seven colors, the last in chart-4', () => {
  const colors = donutParts(SPEND.slice(0, 7)).map((p) => p.color);
  expect(new Set(colors).size).toBe(7);
  expect(colors[6]).toBe('var(--chart-4)');
});

test('over seven parts with an 「其他」 among the first: one 「其他」, last, with everything that is not shown', () => {
  const parts = donutParts([SPEND[0], { label: '其他', value: 700 }, ...SPEND.slice(1)]);
  expect(parts.map((p) => p.label)).toEqual(['餐飲', '居住', '交通', '購物', '娛樂', '醫療', '其他']);
  expect(parts[6].value).toBe(5700);
});

test('the total in the middle; each legend row has its amount and share; a table for screen readers', () => {
  const { container } = render(<DonutChart label="本月支出" centerLabel="本月支出" currency="TWD" data={SPEND.slice(0, 3)} />);
  expect(container.querySelector('.ui-donut-total')?.textContent).toBe('NT$ 34,000');
  const rows = [...container.querySelectorAll('.ui-donut-row')].map((r) => r.textContent);
  expect(rows[1]).toBe('居住NT$ 18,00052.9%');
  expect(screen.getByRole('table', { name: '本月支出' })).toBeTruthy();
  // Without onChange nothing is a button.
  expect(container.querySelectorAll('button').length).toBe(0);
});

test('onChange: a legend row is a button (Enter picks it, aria-pressed follows value); a click on a slice picks too', async () => {
  function Pick() {
    const [sel, setSel] = React.useState<string | null>(null);
    return <DonutChart label="本月支出" currency="TWD" data={SPEND.slice(0, 4)} value={sel} onChange={setSel} />;
  }
  const { container } = render(<Pick />);
  const user = userEvent.setup();
  await user.tab();
  await user.tab();
  await user.keyboard('{Enter}');
  expect(screen.getByRole('button', { name: /居住/ }).getAttribute('aria-pressed')).toBe('true');
  await user.click(container.querySelectorAll('.ui-donut-slice')[2]);
  expect(screen.getByRole('button', { name: /交通/ }).getAttribute('aria-pressed')).toBe('true');
});

test('narrow (under 480 px of its own width): the legend goes under the ring', async () => {
  await page.viewport(1280, 800);
  const { container } = render(
    <div style={{ width: 360 }}>
      <DonutChart label="本月支出" data={SPEND.slice(0, 3)} />
    </div>,
  );
  const ring = (container.querySelector('.ui-donut-ring') as HTMLElement).getBoundingClientRect();
  const legend = (container.querySelector('.ui-donut-legend') as HTMLElement).getBoundingClientRect();
  expect(legend.top).toBeGreaterThanOrEqual(ring.bottom - 1);
});

test('a long total fits inside the ring: smaller first, then compact; the full value stays in the legend and table', async () => {
  await page.viewport(1280, 800);
  const big = [
    { label: '股票', value: 845789 },
    { label: '現金', value: 400000 },
  ];
  const { container } = render(
    <div style={{ width: 340 }}>
      <DonutChart label="資產配置" centerLabel="總資產" currency="TWD" data={big} />
    </div>,
  );
  const total = container.querySelector('.ui-donut-total') as HTMLElement;
  const svg = (container.querySelector('.ui-donut-ring svg') as SVGElement).getBoundingClientRect();
  // The hole: the inner radius is 38 of 120.
  const hole = (svg.width * 76) / 120;
  await expect.poll(() => total.getBoundingClientRect().width).toBeLessThanOrEqual(hole);
  expect(screen.getByRole('table', { name: '資產配置' }).textContent).toContain('NT$ 1,245,789');
  // A total that fits keeps 16 px.
  const small = render(<DonutChart label="本月支出" currency="TWD" data={[{ label: 'a', value: 4200 }]} />);
  expect(getComputedStyle(small.container.querySelector('.ui-donut-total') as HTMLElement).fontSize).toBe('16px');
});

test('in a narrow page column (frameless Card in a Grid [2, 1]), the legend stays inside the card', async () => {
  await page.viewport(1280, 800);
  const { Card, Grid, Page } = await import('../../index');
  const { container } = render(
    <div style={{ width: 1000 }}>
      <Page>
        <Grid columns={[2, 1]}>
          <Card title="淨資產">
            <div style={{ height: 200 }} />
          </Card>
          <Card title="分類">
            <DonutChart label="分類" currency="TWD" data={SPEND.slice(0, 5)} />
          </Card>
        </Grid>
      </Page>
    </div>,
  );
  const card = container.querySelectorAll('.ui-card')[1].getBoundingClientRect();
  for (const el of container.querySelectorAll('.ui-donut-share, .ui-donut-amount'))
    expect(el.getBoundingClientRect().right, el.textContent ?? '').toBeLessThanOrEqual(card.right + 0.5);
});

test('total: the figure the page already has, in the middle and in the table; the shares stay those of the parts', () => {
  const { container } = render(<DonutChart label="資產" currency="TWD" total={34001} data={SPEND.slice(0, 3)} />);
  expect(container.querySelector('.ui-donut-total')?.textContent).toBe('NT$\u00a034,001');
  expect(screen.getByRole('table', { name: '資產' }).textContent).toContain('34,001');
  expect([...container.querySelectorAll('.ui-donut-share')].map((e) => e.textContent)).toEqual(['37.6%', '52.9%', '9.4%']);
});

test('a total made smaller stays so when fonts load later and give the same size again', async () => {
  const { container } = render(<DonutChart label="資產配置" currency="TWD" data={[{ label: '股票', value: 1145000 }]} />);
  const total = container.querySelector('.ui-donut-total') as HTMLElement;
  await document.fonts.ready;
  await expect.poll(() => total.style.fontSize).not.toBe('');
  const px = total.style.fontSize;
  await act(async () => void document.fonts.dispatchEvent(new Event('loadingdone')));
  expect(total.style.fontSize).toBe(px);
});

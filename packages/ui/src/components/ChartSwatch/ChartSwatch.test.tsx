import { expect, test, vi } from 'vitest';
import { render } from '@testing-library/react';
import { BarList, ChartSwatch, DonutChart } from '../../index';

const names = (n: number) => Array.from({ length: n }, (_, i) => ({ label: `資產 ${i + 1}`, value: 100 - i }));
const fills = (root: Element, q: string) => [...root.querySelectorAll<HTMLElement>(q)].map((e) => getComputedStyle(e).backgroundColor);

test.each([3, 7, 9])('%i parts: the swatch, the donut and the list have the same colors', (n) => {
  const data = names(n);
  const { container } = render(
    <>
      <DonutChart label="圖" data={data} />
      <BarList label="排行" items={data} colors="category" />
      <p>
        {data.map((d) => (
          <ChartSwatch key={d.label} data={data} label={d.label} />
        ))}
      </p>
    </>,
  );
  const donut = fills(container, '.ui-donut-swatch');
  const swatch = fills(container, 'p .ui-chart-swatch');
  expect(new Set(donut).size).toBe(Math.min(n, 7));
  // Beyond seven, what the donut grouped has the color of its last part, 「其他」.
  expect(swatch).toEqual(data.map((_, i) => donut[Math.min(i, donut.length - 1)]));
  expect(fills(container, '.ui-barlist-bar')).toEqual(swatch);
});

test('color: the chart color of that number; hidden from screen readers', () => {
  const { container } = render(<ChartSwatch color={3} />);
  const el = container.querySelector('.ui-chart-swatch') as HTMLElement;
  expect(el.style.background).toBe('var(--chart-3)');
  expect(el.getAttribute('aria-hidden')).toBe('true');
  expect(el.getBoundingClientRect().width).toBe(10);
});

test('a label that is not in data: an empty square and a warning', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { container } = render(<ChartSwatch data={names(2)} label="沒有" />);
  expect(fills(container, '.ui-chart-swatch')).toEqual(['rgba(0, 0, 0, 0)']);
  expect(warn.mock.calls.flat().join(' ')).toContain('ChartSwatch');
  warn.mockRestore();
});

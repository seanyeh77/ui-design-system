import { expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from 'vitest/browser';
import { BarList, DonutChart } from '../../index';

const SPEND = [
  { label: '餐飲', value: 18420 },
  { label: '居家', value: 12900 },
  { label: '娛樂', value: 30 },
  { label: '其他', value: 140 },
];
const bars = (root: Element) => [...root.querySelectorAll<HTMLElement>('.ui-barlist-bar')];

test('rows: name, full amount and share on one line; the bar against the largest, on a full-width track', () => {
  const { container } = render(<BarList label="本月支出分類" currency="TWD" items={SPEND} />);
  expect(screen.getByRole('list', { name: '本月支出分類' })).toBeTruthy();
  const first = container.querySelector('.ui-barlist-row') as HTMLElement;
  expect(first.querySelector('.ui-barlist-amount')?.textContent).toBe('NT$ 18,420');
  expect(first.querySelector('.ui-barlist-share')?.textContent).toBe('58.5%');
  const [a, b] = bars(container);
  const track = (a.parentElement as HTMLElement).getBoundingClientRect().width;
  expect(a.getBoundingClientRect().width).toBeCloseTo(track, 0);
  expect(b.getBoundingClientRect().width).toBeCloseTo((track * 12900) / 18420, 0);
  // The track itself has a color: a short bar is seen against the whole.
  expect(getComputedStyle(a.parentElement as Element).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  // Name, amount and share never wrap.
  expect(getComputedStyle(first.querySelector('.ui-barlist-amount') as Element).whiteSpace).toBe('nowrap');
});

test('a tiny share still shows a 4 px bar; 0 shows none', () => {
  const { container } = render(
    <BarList
      label="排行"
      items={[
        { label: 'a', value: 100000 },
        { label: 'b', value: 3 },
        { label: 'c', value: 0 },
      ]}
    />,
  );
  const [, tiny, none] = bars(container);
  expect(tiny.getBoundingClientRect().width).toBe(4);
  expect(none.getBoundingClientRect().width).toBe(0);
});

test('colors: single chart-1 by default (merchants); category follows DonutChart, 其他 in chart-4', () => {
  const { container } = render(
    <>
      <div id="single">
        <BarList label="商家" items={SPEND} />
      </div>
      <div id="cat">
        <BarList label="分類" items={SPEND} colors="category" />
      </div>
      <DonutChart label="分類" data={SPEND} />
    </>,
  );
  const single = bars(container.querySelector('#single') as Element).map((b) => b.style.background);
  expect(new Set(single)).toEqual(new Set(['var(--chart-1)']));
  const cat = bars(container.querySelector('#cat') as Element).map((b) => b.style.background);
  expect(cat).toEqual(['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)']);
  const swatches = [...container.querySelectorAll<HTMLElement>('.ui-donut-swatch')].map((s) => s.style.background);
  expect(swatches).toEqual(cat);
});

test('onChange: rows are buttons, a click or Enter picks one; the picked row is aria-pressed', async () => {
  const onChange = vi.fn();
  render(<BarList label="分類" currency="TWD" items={SPEND} value="居家" onChange={onChange} />);
  const rows = screen.getAllByRole('button');
  expect(rows[1].getAttribute('aria-pressed')).toBe('true');
  await userEvent.click(rows[0]);
  expect(onChange).toHaveBeenLastCalledWith('餐飲', { label: '餐飲', value: 18420 });
  rows[2].focus();
  await userEvent.keyboard('{Enter}');
  expect(onChange).toHaveBeenLastCalledWith('娛樂', { label: '娛樂', value: 30 });
});

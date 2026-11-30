// Kura: charts that open a month, legends that hide a series, and tooltips that keep the full amount under a 萬 axis.
import { expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from 'vitest/browser';
import { BarChart, LineChart } from '../../index';

const months = ['9 月', '10 月', '11 月'];
const income = { name: '收入', values: [191400, 205000, 188000] };
const spend = { name: '支出', values: [152300, 171000, 160500] };

test('a 萬 axis keeps the full amount in the tooltip and the table: NT$ 191,400 (BarChart and LineChart)', async () => {
  const { container } = render(
    <>
      <BarChart label="每月收支" labels={months} series={[income, spend]} format="compact" currency="TWD" />
      <LineChart label="收入走勢" labels={months} series={[income, spend]} format="compact" currency="TWD" />
    </>,
  );
  const [bars, lines] = [...container.querySelectorAll<HTMLElement>('.ui-chart')];
  // The axis is short…
  expect([...bars.querySelectorAll('.ui-chart-tick')].map((t) => t.textContent).some((t) => t?.includes('萬'))).toBe(true);
  // …the tooltip is not.
  await userEvent.hover(bars.querySelector('.ui-bar-slot') as HTMLElement);
  expect(bars.querySelector('.ui-chart-tip')?.textContent).toContain('NT$ 191,400');
  await userEvent.hover(lines.querySelector('.ui-chart-col') as HTMLElement);
  expect(lines.querySelector('.ui-chart-tip')?.textContent).toContain('NT$ 191,400');
  // The data tables too.
  expect(bars.querySelector('[role=table]')?.textContent).toContain('NT$ 191,400');
  expect(lines.querySelector('[role=table]')?.textContent).toContain('NT$ 191,400');
});

test('onSelect: a click on a bar gives its month and series; Enter on the focused month gives the month', async () => {
  const onSelect = vi.fn();
  const { container } = render(<BarChart label="每月收支" labels={months} series={[income, spend]} onSelect={onSelect} />);
  const slot = container.querySelectorAll('.ui-bar-slot')[1];
  await userEvent.click(slot.querySelectorAll('.ui-bar')[1]);
  expect(onSelect).toHaveBeenLastCalledWith('10 月', '支出');
  const chart = screen.getByRole('application', { name: '每月收支' });
  chart.focus();
  await userEvent.keyboard('{ArrowRight}{ArrowRight}{Enter}');
  expect(onSelect).toHaveBeenLastCalledWith('11 月', undefined);
  expect(chart.getAttribute('aria-description')).toContain('Enter');
});

test('onSelect on LineChart: click a point column, or Enter with the keyboard; one series gives its name', async () => {
  const onSelect = vi.fn();
  const { container } = render(<LineChart label="支出走勢" labels={months} series={[spend]} onSelect={onSelect} />);
  // A DOM click: the test runner's pointer finds the column by its place among siblings, which the guide inside shifts.
  (container.querySelectorAll('.ui-chart-col')[2] as HTMLElement).click();
  expect(onSelect).toHaveBeenLastCalledWith('11 月', '支出');
  const chart = screen.getByRole('application', { name: '支出走勢' });
  chart.focus();
  await userEvent.keyboard('{Home}{Enter}');
  expect(onSelect).toHaveBeenLastCalledWith('9 月', '支出');
});

test('legend: a click hides a series (bars, lines and tooltip), again shows it; the last one shown cannot be hidden', async () => {
  const { container } = render(
    <>
      <BarChart label="每月收支" labels={months} series={[income, spend]} />
      <LineChart label="收支走勢" labels={months} series={[income, spend]} />
    </>,
  );
  const [bars, lines] = [...container.querySelectorAll<HTMLElement>('.ui-chart')];
  const keyOf = (root: HTMLElement, name: string) =>
    [...root.querySelectorAll<HTMLButtonElement>('.ui-chart-key')].find((b) => b.textContent === name) as HTMLButtonElement;
  expect(bars.querySelectorAll('.ui-bar').length).toBe(6);
  await userEvent.click(keyOf(bars, '支出'));
  expect(keyOf(bars, '支出').getAttribute('aria-pressed')).toBe('false');
  expect(bars.querySelectorAll('.ui-bar').length).toBe(3);
  // The other one is now the last shown: it stays.
  expect(keyOf(bars, '收入').getAttribute('aria-disabled')).toBe('true');
  // aria-disabled: a pointer still reaches it (a DOM click), and nothing changes.
  keyOf(bars, '收入').click();
  expect(bars.querySelectorAll('.ui-bar').length).toBe(3);
  await userEvent.click(keyOf(bars, '支出'));
  expect(bars.querySelectorAll('.ui-bar').length).toBe(6);

  expect(lines.querySelectorAll('.ui-chart-line').length).toBe(2);
  await userEvent.click(keyOf(lines, '收入'));
  expect(lines.querySelectorAll('.ui-chart-line').length).toBe(1);
  await userEvent.hover(lines.querySelector('.ui-chart-col') as HTMLElement);
  expect(lines.querySelector('.ui-chart-tip')?.textContent).not.toContain('收入');
  // The legend entry never wraps and is at least 24 px tall to point at.
  const key = keyOf(lines, '收入');
  expect(getComputedStyle(key).whiteSpace).toBe('nowrap');
  expect(key.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
});

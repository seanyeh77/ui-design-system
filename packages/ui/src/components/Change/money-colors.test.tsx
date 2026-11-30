import { afterEach, expect, test } from 'vitest';
import { render } from '@testing-library/react';
import { BarChart, Change, DataTable, initTheme, setMoneyColors, storedMoneyColors, themeScript } from '../../index';

afterEach(() => {
  setMoneyColors('expense-red');
  document.documentElement.removeAttribute('data-money');
});

const color = (el: Element | null) => getComputedStyle(el as Element).color;
const varColor = (name: string) => {
  const probe = document.createElement('span');
  probe.style.color = `var(--${name})`;
  document.body.append(probe);
  const c = getComputedStyle(probe).color;
  probe.remove();
  return c;
};

function page() {
  return render(
    <>
      <Change kind="money" value={1280} />
      <Change kind="money" value={-2340} />
      <DataTable
        label="交易"
        urlSync={false}
        rows={[
          { id: 'a', name: '薪資', amt: 52000 },
          { id: 'b', name: '房租', amt: -18000 },
        ]}
        columns={[
          { key: 'name', label: '名稱' },
          { key: 'amt', label: '金額', format: 'money', sign: 'money' },
        ]}
      />
      <BarChart
        label="每月結餘"
        signColors="money"
        data={[
          { label: '9 月', value: 11000 },
          { label: '10 月', value: -4000 },
        ]}
      />
    </>,
  );
}

/** The colors of income and of expense in Change, a DataTable cell and a bar. */
function colors(container: HTMLElement) {
  const [inC, outC] = [...container.querySelectorAll(':scope > .ui-change')];
  const [inCell, outCell] = [...container.querySelectorAll('.ui-dt-body .ui-change')];
  const [inBar, outBar] = [...container.querySelectorAll<HTMLElement>('.ui-bar')].map((b) => getComputedStyle(b).backgroundColor);
  return { income: [color(inC), color(inCell), inBar], expense: [color(outC), color(outCell), outBar] };
}

test('money colors: income green and expense red by default; setMoneyColors("income-red") swaps them in Change, DataTable and the chart', () => {
  const { container } = page();
  const red = varColor('money-red');
  const green = varColor('money-green');
  expect(red).not.toBe(green);
  expect(colors(container)).toEqual({ income: [green, green, green], expense: [red, red, red] });
  setMoneyColors('income-red');
  expect(colors(container)).toEqual({ income: [red, red, red], expense: [green, green, green] });
  setMoneyColors('expense-red');
  expect(colors(container)).toEqual({ income: [green, green, green], expense: [red, red, red] });
});

test('the choice is remembered: initTheme and themeScript apply it before the first paint', () => {
  setMoneyColors('income-red');
  expect(storedMoneyColors()).toBe('income-red');
  document.documentElement.removeAttribute('data-money');
  new Function(themeScript)();
  expect(document.documentElement.getAttribute('data-money')).toBe('income-red');
  document.documentElement.removeAttribute('data-money');
  initTheme();
  expect(document.documentElement.getAttribute('data-money')).toBe('income-red');
  setMoneyColors('expense-red');
  expect(storedMoneyColors()).toBe('expense-red');
  expect(document.documentElement.hasAttribute('data-money')).toBe(false);
});

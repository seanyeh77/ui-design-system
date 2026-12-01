import { afterEach, expect, test } from 'vitest';
import { render } from '@testing-library/react';
import { Change, DataTable, KpiCard, setMarketColors } from '../../index';

afterEach(() => setMarketColors('red-up'));

const color = (el: Element | null) => getComputedStyle(el as Element).color;
const varColor = (name: string) => {
  const probe = document.createElement('span');
  probe.style.color = `var(--${name})`;
  document.body.append(probe);
  const c = getComputedStyle(probe).color;
  probe.remove();
  return c;
};

test('market moves: an up caret and 「+」 in market-up (red), a down caret and 「−」 in market-down (green); read 「上漲 1.85 %」', () => {
  const { container } = render(
    <>
      <Change value={1.85} unit="%" />
      <Change value={-15} decimals={0} />
      <Change value={0.001} />
    </>,
  );
  const [up, down, flat] = [...container.querySelectorAll('.ui-change')];
  // The caret is an icon, not a character: the text is the signed figure and the words only.
  expect(up.querySelector(':scope > [aria-hidden="true"]')?.textContent).toBe('+1.85\u00a0%');
  const upCaret = up.querySelector('.ui-change-arrow svg.ui-glyph-trend');
  expect(upCaret).toBeTruthy();
  expect(up.querySelector('.ui-visually-hidden')?.textContent).toBe('上漲 1.85 %');
  expect(color(up)).toBe(varColor('market-red'));
  expect(down.textContent).toContain('−15');
  const downCaret = down.querySelector('.ui-change-arrow svg.ui-glyph-trend');
  expect(downCaret).toBeTruthy();
  expect(downCaret?.innerHTML).not.toBe(upCaret?.innerHTML);
  expect(color(down)).toBe(varColor('market-green'));
  expect(flat.querySelector('.ui-visually-hidden')?.textContent).toBe('持平 0.00');
  expect(flat.querySelector('.ui-change-arrow')).toBeNull();
});

test('setMarketColors("green-up") swaps the market colors everywhere', () => {
  const { container } = render(<Change value={2} />);
  const el = container.querySelector('.ui-change');
  setMarketColors('green-up');
  expect(color(el)).toBe(varColor('market-green'));
  setMarketColors('red-up');
  expect(color(el)).toBe(varColor('market-red'));
});

test('money: income color with 「+」, expense color with 「−」, written as money', () => {
  const { container } = render(
    <>
      <Change kind="money" value={52000} currency="TWD" />
      <Change kind="money" value={-2340} currency="TWD" />
    </>,
  );
  const [inc, exp] = [...container.querySelectorAll('.ui-change')];
  expect(inc.textContent).toBe('+NT$ 52,000');
  expect(color(inc)).toBe(varColor('income'));
  expect(exp.textContent).toBe('−NT$ 2,340');
  expect(color(exp)).toBe(varColor('expense'));
});

test('KpiCard direction="market": the change in market colors, 「（上漲）」 not 「（改善）」', () => {
  const { container } = render(<KpiCard label="0050" value={196.35} decimals={2} delta={1.2} direction="market" />);
  const change = container.querySelector('.ui-kpi-change');
  expect(color(change)).toBe(varColor('market-red'));
  expect(container.querySelector('.ui-kpi-note')?.textContent).toContain('（上漲）');
});

test('DataTable sign: 「+」 on positives and the colors by sign; search text has the sign too', () => {
  const { container } = render(
    <DataTable
      label="持股"
      urlSync={false}
      rows={[
        { id: 'a', name: '0050', chg: 1.85 },
        { id: 'b', name: '2330', chg: -15 },
      ]}
      columns={[
        { key: 'name', label: '代號' },
        { key: 'chg', label: '漲跌', numeric: true, decimals: 2, sign: 'market' },
      ]}
    />,
  );
  const cells = [...container.querySelectorAll('.ui-dt-body .ui-change')];
  expect(cells[0].textContent).toBe('+1.85');
  expect(cells[0].querySelector('svg.ui-glyph-trend')).toBeTruthy();
  expect(color(cells[0])).toBe(varColor('market-red'));
  expect(cells[1].textContent).toBe('−15.00');
  expect(cells[1].querySelector('svg.ui-glyph-trend')?.innerHTML).not.toBe(cells[0].querySelector('svg.ui-glyph-trend')?.innerHTML);
  expect(color(cells[1])).toBe(varColor('market-green'));
});

import { afterEach, expect, test } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { StatList, type StatItem } from '../../index';

afterEach(cleanup);

const items = (n: number): StatItem[] => Array.from({ length: n }, (_, i) => ({ label: `項目 ${i}`, value: i + 1, unit: '件' }));
/** How many items stand in each row. */
const rows = (root: HTMLElement) => {
  const tops = [...root.querySelectorAll('.ui-stat')].map((e) => Math.round(e.getBoundingClientRect().top));
  return [...new Set(tops)].map((t) => tops.filter((x) => x === t).length);
};

test.each([
  [2, 900, [2]],
  [3, 900, [3]],
  [4, 900, [4]],
  [4, 500, [2, 2]],
  [3, 358, [2, 1]],
  [4, 240, [2, 2]],
  [6, 900, [3, 3]],
])('StatList: %i figures in %i px', (n, width, want) => {
  const { container } = render(
    <div style={{ width }}>
      <StatList items={items(n)} />
    </div>,
  );
  expect(rows(container)).toEqual(want);
  expect((container.querySelector('dl') as HTMLElement).scrollWidth).toBeLessThanOrEqual(width);
});

test('StatList: no lines around the figures; two in a wide card stay together', () => {
  const { container } = render(
    <div style={{ width: 1200 }}>
      <StatList items={items(2)} />
    </div>,
  );
  for (const el of container.querySelectorAll('.ui-stats, .ui-stats *')) {
    const cs = getComputedStyle(el);
    expect([cs.borderTopWidth, cs.borderBottomWidth, cs.borderLeftWidth, cs.boxShadow]).toEqual(['0px', '0px', '0px', 'none']);
  }
  const [a, b] = [...container.querySelectorAll('.ui-stat')].map((e) => e.getBoundingClientRect());
  expect(b.left - a.left).toBe(264);
});

test('StatList: signed delta with its unit; good or bad only with a direction; none when it rounds to zero', () => {
  const { container } = render(
    <StatList
      items={[
        { label: 'a', value: 24.3, unit: '°C', decimals: 1, delta: 0.3 },
        { label: 'b', value: 12, unit: '件', delta: 5, compareLabel: '較昨天', direction: 'down' },
        { label: 'c', value: 12840, format: 'money', delta: -1200, direction: 'down' },
        { label: 'd', value: 1, unit: '°C', decimals: 1, delta: -0.01, direction: 'up' },
      ]}
    />,
  );
  const text = [...container.querySelectorAll('.ui-stat-under')].map((e) => e.textContent?.replaceAll('\u00a0', ' '));
  expect(text).toEqual(['+0.3 °C 較上次', '+5 件 較昨天（變差）', '−NT$ 1,200 較上次（改善）', '0.0 °C 較上次']);
  expect(container.querySelectorAll('.is-good, .is-bad').length).toBe(2);
});

test('StatList: no value is 「-」, read as 「無資料」, without unit, tone or delta', () => {
  const { container } = render(<StatList items={[{ label: '等待時間', value: null, unit: '分', delta: 2, tone: 'danger', note: '沒有回報' }]} />);
  expect(screen.getByText('無資料')).toBeTruthy();
  expect(container.querySelector('.ui-stat-value')?.textContent).toBe('-無資料');
  expect(container.querySelector('.is-danger, .ui-stat-delta')).toBeNull();
  expect(screen.getByText('沒有回報')).toBeTruthy();
});

test('StatList: a long figure gets smaller inside its column and keeps the baseline of its row', () => {
  const { container } = render(
    <div style={{ width: 300 }}>
      <StatList
        items={[
          { label: '總費用', value: 128400000, format: 'money' },
          { label: '使用者', value: 86, unit: '人' },
        ]}
      />
    </div>,
  );
  const [long, short] = [...container.querySelectorAll<HTMLElement>('.ui-stat-value')];
  expect(long.scrollWidth).toBeLessThanOrEqual(long.clientWidth);
  expect(parseFloat(getComputedStyle(long).fontSize)).toBeLessThan(24);
  expect(long.getBoundingClientRect().height).toBe(short.getBoundingClientRect().height);
});

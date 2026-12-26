import { expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { ItemList, type ItemListItem } from '../../index';

const items = (n: number, flagged: number[] = []): ItemListItem[] =>
  Array.from({ length: n }, (_, i) => ({ name: 'n' + i, value: String(i), tone: flagged.includes(i) ? 'warning' : undefined }));

test('ItemList: up to 10 items are all shown; over 10 the first 8, and a button with the number left', async () => {
  const { container, rerender } = render(<ItemList items={items(10)} />);
  expect(screen.queryByRole('button')).toBeNull();
  rerender(<ItemList items={items(29)} />);
  const more = await screen.findByRole('button', { name: '顯示其餘 21 個' });
  const box = (container.querySelector('.ui-clamp') as HTMLElement).getBoundingClientRect();
  const rows = [...container.querySelectorAll('.ui-il-row')].map((r) => r.getBoundingClientRect().bottom);
  expect(rows[7]).toBeLessThanOrEqual(box.bottom + 1);
  expect(rows[8]).toBeGreaterThan(box.bottom + 1);
  await userEvent.setup().click(more);
  expect((container.querySelector('.ui-clamp') as HTMLElement).getBoundingClientRect().bottom).toBeGreaterThanOrEqual(rows[28] - 1);
});

test('ItemList: items with a tone go first in a named group; no groups when none or all have one', () => {
  const { rerender } = render(<ItemList items={items(4, [2])} />);
  expect(screen.getByRole('list', { name: '需要注意' }).textContent).toBe('n22');
  expect(screen.getByRole('list', { name: '其他' }).textContent).toBe('n00n11n33');
  rerender(<ItemList items={items(2, [0, 1])} />);
  expect(screen.queryByText('需要注意')).toBeNull();
});

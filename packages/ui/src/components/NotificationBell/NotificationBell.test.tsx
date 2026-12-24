import { expect, test, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { NotificationBell } from '../../index';

const items = [
  { id: 'a', title: '部署完成', time: '5 分鐘前' },
  { id: 'b', title: '帳單已寄出', read: true },
];

test('NotificationBell: open, defaultOpen and onOpenChange; onSelect gets the item and closes the panel', async () => {
  const user = userEvent.setup();
  const onOpenChange = vi.fn();
  const onSelect = vi.fn();
  render(<NotificationBell items={items} onOpenChange={onOpenChange} onSelect={onSelect} />);
  await user.click(screen.getByRole('button', { name: /^通知中心/ }));
  expect(onOpenChange).toHaveBeenLastCalledWith(true, 'trigger');
  await user.click(await screen.findByRole('button', { name: /部署完成/ }));
  expect(onSelect).toHaveBeenCalledWith(items[0]);
  expect(onOpenChange).toHaveBeenLastCalledWith(false, 'select');
  await waitFor(() => expect(screen.queryByRole('button', { name: /部署完成/ })).toBeNull());
});

test('NotificationBell: controlled open stays open after a pick', async () => {
  const user = userEvent.setup();
  const onSelect = vi.fn();
  render(<NotificationBell items={items} open onSelect={onSelect} />);
  await user.click(await screen.findByRole('button', { name: /帳單已寄出/ }));
  expect(onSelect).toHaveBeenCalledWith(items[1]);
  // Controlled: stays open until the page changes `open`.
  expect(screen.getByRole('button', { name: /部署完成/ })).toBeTruthy();
});

test('unreadCount: the number and the name use it, not the items that were loaded', () => {
  const items = [{ id: 1, title: '備份完成' }];
  const { rerender } = render(<NotificationBell items={items} unreadCount={73} />);
  expect(screen.getByRole('button', { name: '通知中心，73 則未讀' }).textContent).toBe('73');
  rerender(<NotificationBell items={items} unreadCount={0} />);
  expect(screen.getByRole('button', { name: '通知中心' }).textContent).toBe('');
});

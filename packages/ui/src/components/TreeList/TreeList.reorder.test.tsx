import * as React from 'react';
import { expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from 'vitest/browser';
import { TreeList, type TreeNode } from '../../index';

const CATS: TreeNode[] = [
  {
    id: 'food',
    name: '餐飲',
    children: [
      { id: 'breakfast', name: '早餐' },
      { id: 'out', name: '外食' },
    ],
  },
  { id: 'home', name: '居家', children: [{ id: 'bills', name: '水電' }] },
  { id: 'car', name: '交通' },
];
const ids = (list: TreeNode[]): unknown => list.map((n) => (n.children ? { [n.id]: ids(n.children) } : n.id));

function Tree({ onMove }: { onMove: (items: TreeNode[], m: { id: string; parentId: string | null; index: number }) => void }) {
  const [items, setItems] = React.useState(CATS);
  return (
    <TreeList
      kind="plain"
      label="分類"
      items={items}
      defaultOpen={['food', 'home']}
      onReorder={(next, m) => {
        setItems(next);
        onMove(next, m);
      }}
    />
  );
}

test('keyboard: Space picks an item up, ↓ moves it, → puts it under the item before, Space puts it down', async () => {
  const onMove = vi.fn();
  render(<Tree onMove={onMove} />);
  const grip = screen.getByRole('button', { name: '移動 交通' });
  grip.focus();
  await userEvent.keyboard(' ');
  expect(grip.getAttribute('aria-pressed')).toBe('true');
  // 交通 is last, after 水電: → makes it a child of 居家, after 水電.
  await userEvent.keyboard('{ArrowRight} ');
  expect(onMove).toHaveBeenCalledTimes(1);
  const [items, move] = onMove.mock.calls[0];
  expect(ids(items)).toEqual([{ food: ['breakfast', 'out'] }, { home: ['bills', 'car'] }]);
  expect(move).toEqual({ id: 'car', parentId: 'home', index: 1 });
  // The grip keeps the focus on the moved item.
  await expect.poll(() => (document.activeElement as HTMLElement)?.getAttribute('aria-label')).toBe('移動 交通');
});

test('a parent moves with its children (folded while it moves); Esc puts it back', async () => {
  const onMove = vi.fn();
  const { container } = render(<Tree onMove={onMove} />);
  const grip = screen.getByRole('button', { name: '移動 餐飲' });
  grip.focus();
  await userEvent.keyboard(' ');
  // Its children fold away while it is moving.
  await expect.poll(() => container.querySelectorAll('.ui-reorder-row.is-under').length).toBe(2);
  await userEvent.keyboard('{Escape}');
  expect(onMove).not.toHaveBeenCalled();
  expect(container.querySelectorAll('.ui-reorder-row').length).toBe(0);
  grip.focus();
  await userEvent.keyboard(' {ArrowDown}{ArrowDown}{ArrowDown} ');
  expect(ids(onMove.mock.calls[0][0])).toEqual([{ home: ['bills'] }, 'car', { food: ['breakfast', 'out'] }]);
});

test('pointer: dragging the grip down moves the item, the rows between slide up to make room', async () => {
  const onMove = vi.fn();
  const { container } = render(<Tree onMove={onMove} />);
  const rows = [...container.querySelectorAll<HTMLElement>('[role="treeitem"]')];
  const grip = rows[1].querySelector('.ui-reorder-grip') as HTMLElement; // 早餐
  const r = grip.getBoundingClientRect();
  const y0 = r.top + r.height / 2;
  const h = rows[1].getBoundingClientRect().height;
  grip.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 1, clientX: r.left + 5, clientY: y0 }));
  await new Promise((res) => requestAnimationFrame(res));
  grip.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, clientX: r.left + 5, clientY: y0 + h * 1.2 }));
  // 外食 slid up into 早餐's place.
  await expect.poll(() => rows[2].style.transform).toContain(`-${h}px`);
  grip.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, clientX: r.left + 5, clientY: y0 + h * 1.2 }));
  expect(ids(onMove.mock.calls[0][0])).toEqual([{ food: ['out', 'breakfast'] }, { home: ['bills'] }, 'car']);
});

test('the grip keeps its room when hidden (the text does not move on hover) and only it starts a drag', () => {
  const { container } = render(<Tree onMove={() => {}} />);
  const grip = container.querySelector('.ui-reorder-grip') as HTMLElement;
  expect(getComputedStyle(grip).opacity).toBe('0');
  expect(grip.getBoundingClientRect().width).toBe(24);
  expect(getComputedStyle(grip).touchAction).toBe('none');
  expect(getComputedStyle(grip.closest('[role="treeitem"]') as Element).touchAction).not.toBe('none');
});

import * as React from 'react';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { page, userEvent } from 'vitest/browser';
import { DataTable } from '../../index';

// Development warnings are said once per page: caught from the first render on.
const warned: string[] = [];
const realWarn = console.warn;
beforeAll(() => {
  console.warn = (...a: unknown[]) => void warned.push(a.map(String).join(' '));
});
afterAll(() => {
  console.warn = realWarn;
});

type Rule = { id: number; when: string; to: string };
const RULES: Rule[] = [
  { id: 1, when: '包含「全聯」', to: '居家' },
  { id: 2, when: '包含「Uber」', to: '交通' },
  { id: 3, when: '金額大於 NT$ 10,000', to: '大額' },
  { id: 4, when: '其他', to: '未分類' },
];

function Rules({ onMove }: { onMove: (rows: Rule[], m: { row: Rule; from: number; to: number }) => void }) {
  const [rows, setRows] = React.useState(RULES);
  return (
    <DataTable
      label="分類規則"
      urlSync={false}
      rows={rows}
      columns={[
        { key: 'when', label: '條件', sortable: true },
        { key: 'to', label: '分類' },
      ]}
      onReorder={(next, m) => {
        setRows(next);
        onMove(next, m);
      }}
    />
  );
}

test('keyboard: a row moves down two places with Space, ↓ ↓, Space; the new rows and the move come back', async () => {
  await page.viewport(1280, 800);
  const onMove = vi.fn();
  render(<Rules onMove={onMove} />);
  const grip = screen.getByRole('button', { name: '移動 包含「全聯」' });
  grip.focus();
  await userEvent.keyboard(' {ArrowDown}{ArrowDown} ');
  const [rows, move] = onMove.mock.calls[0];
  expect(rows.map((r: Rule) => r.id)).toEqual([2, 3, 1, 4]);
  expect(move).toEqual({ row: RULES[0], from: 0, to: 2 });
  await expect.poll(() => (document.activeElement as HTMLElement)?.getAttribute('aria-label')).toBe('移動 包含「全聯」');
});

test('pointer: dragging a grip up; the rows in between slide down to make room', async () => {
  await page.viewport(1280, 800);
  const onMove = vi.fn();
  const { container } = render(<Rules onMove={onMove} />);
  const rows = [...container.querySelectorAll<HTMLElement>('.ui-dt-body .ui-dt-row')];
  const grip = rows[3].querySelector('.ui-reorder-grip') as HTMLElement;
  const r = grip.getBoundingClientRect();
  const h = rows[3].getBoundingClientRect().height;
  const at = (dy: number) => ({ bubbles: true, button: 0, pointerId: 1, clientX: r.left + 4, clientY: r.top + r.height / 2 + dy });
  grip.dispatchEvent(new PointerEvent('pointerdown', at(0)));
  await new Promise((res) => requestAnimationFrame(res));
  grip.dispatchEvent(new PointerEvent('pointermove', at(-h * 2.2)));
  await expect.poll(() => rows[2].style.transform).toContain(`${h}px`);
  grip.dispatchEvent(new PointerEvent('pointerup', at(-h * 2.2)));
  expect(onMove.mock.calls[0][0].map((x: Rule) => x.id)).toEqual([1, 4, 2, 3]);
});

test('with onReorder no column sorts: no 「排序」 button, no sort on the headings (a sort would turn the grips off)', async () => {
  await page.viewport(1280, 800);
  const { container } = render(<Rules onMove={() => {}} />);
  expect(screen.queryAllByRole('button', { name: /^移動 / }).length).toBe(4);
  expect(screen.queryByRole('button', { name: /排序/ })).toBeNull();
  expect(container.querySelectorAll('.ui-dt-head [aria-sort]').length).toBe(0);
  // The column asked for sortable: true, which onReorder overrides: development says so.
  expect(warned.some((w) => w.includes('onReorder turns column sorting off'))).toBe(true);
});

test('phone cards: the grip sits at the start of the card title, and only it starts a drag', async () => {
  await page.viewport(390, 844);
  const { container } = render(<Rules onMove={() => {}} />);
  const grip = container.querySelector('.ui-dt-body .ui-reorder-grip') as HTMLElement;
  expect(grip.getBoundingClientRect().width).toBe(24);
  expect(getComputedStyle(grip).touchAction).toBe('none');
  await page.viewport(1280, 800);
});

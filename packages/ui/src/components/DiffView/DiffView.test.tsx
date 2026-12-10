import { expect, test } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { DiffView } from '../../index';

const lines = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('\n');
// 30 lines; line 5 changes, line 25 is removed, and a line is added after line 25.
const before = lines(30, (i) => `int v${i + 1} = ${i + 1};`);
const after = before.replace('int v5 = 5;', 'int v5 = 50;').replace('int v25 = 25;\n', '').replace('int v26 = 26;', 'int v26 = 26;\nfree(p);');

function view(width: number, props: Partial<React.ComponentProps<typeof DiffView>> = {}) {
  return render(
    <div style={{ width }}>
      <DiffView fileName="v.c" oldLabel="第 3 次送出" newLabel="第 4 次送出" oldText={before} newText={after} {...props} />
    </div>,
  );
}

test('the header shows both names and the counts; screen readers hear the counts', () => {
  const { container } = view(900);
  const head = container.querySelector('.ui-dv-head');
  expect(head?.querySelector('.ui-dv-labels')?.textContent).toBe('第 3 次送出 到 第 4 次送出');
  expect(head?.querySelector('.ui-dv-add-n')?.textContent).toBe('+2');
  expect(head?.querySelector('.ui-dv-del-n')?.textContent).toBe('−2');
  expect(head?.textContent).toContain('新增 2 行，刪除 2 行');
  expect(screen.getByRole('region', { name: '第 3 次送出 和 第 4 次送出 的差異' })).toBeTruthy();
});

test('side by side from 720 px of its own width, one merged column below, following its box', async () => {
  const { container, rerender } = view(900);
  const root = container.querySelector('.ui-dv') as HTMLElement;
  expect(root.classList.contains('is-split')).toBe(true);
  // The changed line 5: removed on the left, added on the right, in one row.
  const row = [...container.querySelectorAll('.ui-dv-row.is-split')].find((r) => r.querySelector('.is-del'));
  expect(row?.querySelector('[data-side="old"]')?.classList.contains('is-del')).toBe(true);
  expect(row?.querySelector('[data-side="new"]')?.classList.contains('is-add')).toBe(true);
  // A side with no line is hatched.
  const empty = container.querySelector<HTMLElement>('.ui-dv-half.is-empty');
  expect(empty).toBeTruthy();
  expect(getComputedStyle(empty as HTMLElement).backgroundImage).toContain('repeating-linear-gradient');

  rerender(
    <div style={{ width: 600 }}>
      <DiffView fileName="v.c" oldLabel="第 3 次送出" newLabel="第 4 次送出" oldText={before} newText={after} />
    </div>,
  );
  await waitFor(() => expect(root.classList.contains('is-unified')).toBe(true));
  // Merged: the removed line comes right above the added one, with two number columns.
  const rows = [...container.querySelectorAll('.ui-dv-row')];
  const del = rows.findIndex((r) => r.classList.contains('is-del'));
  expect(rows[del + 1].classList.contains('is-add')).toBe(true);
  expect([...rows[del].querySelectorAll('.ui-dv-num')].map((n) => n.textContent)).toEqual(['5', '']);
  expect([...rows[del + 1].querySelectorAll('.ui-dv-num')].map((n) => n.textContent)).toEqual(['', '5']);
});

test('layout fixes one form at any width', () => {
  const { container } = view(400, { layout: 'split' });
  expect(container.querySelector('.ui-dv')?.classList.contains('is-split')).toBe(true);
});

test('changed words of a paired line get a stronger tint than the line', () => {
  const { container } = view(600);
  const del = container.querySelector('.ui-dv-row.is-del') as HTMLElement;
  const add = container.querySelector('.ui-dv-row.is-add') as HTMLElement;
  expect(del.querySelector('.ui-dv-chg')?.textContent).toBe('5');
  expect(add.querySelector('.ui-dv-chg')?.textContent).toBe('50');
  const line = getComputedStyle(del).backgroundColor;
  const chg = getComputedStyle(del.querySelector('.ui-dv-chg') as HTMLElement).backgroundColor;
  expect(line).not.toBe(chg);
  // Syntax colours stay: the keyword keeps its class.
  expect(del.querySelector('.is-keyword')?.textContent).toBe('int');
  // A line removed with no partner has no word marks.
  const lone = [...container.querySelectorAll('.ui-dv-row.is-del')].find((r) => r.textContent?.includes('v25'));
  expect(lone?.querySelector('.ui-dv-chg')).toBeNull();
});

test('each changed line has a sign and says 刪除 or 新增', () => {
  const { container } = view(600);
  const del = container.querySelector('.ui-dv-row.is-del') as HTMLElement;
  const add = container.querySelector('.ui-dv-row.is-add') as HTMLElement;
  expect(del.querySelector('.ui-dv-sign')?.textContent).toBe('−');
  expect(add.querySelector('.ui-dv-sign')?.textContent).toBe('+');
  expect(del.querySelector('.ui-dv-sr')?.textContent).toBe('刪除，第 5 行：');
  expect(add.querySelector('.ui-dv-sr')?.textContent).toBe('新增，第 5 行：');
  expect(del.querySelector('.ui-dv-sign')?.getAttribute('aria-hidden')).toBe('true');
});

test('unchanged runs keep 3 lines around each change and fold the rest; a click expands the run', async () => {
  const { container } = view(600);
  const bars = [...container.querySelectorAll<HTMLButtonElement>('.ui-dv-more')];
  // Lines 1 to 4 show (less than 3 + a fold of 2 would hide only 1). Lines 6 to 24: 3 + 13 hidden + 3. Lines 27 to 30 of
  // the new text after the last change: 3 shown, 1 hidden stays.
  expect(bars.map((b) => b.textContent)).toEqual(['顯示 13 行未變更']);
  expect(getComputedStyle(bars[0]).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  const before = container.querySelectorAll('.ui-dv-row').length;
  await userEvent.click(bars[0]);
  expect(container.querySelector('.ui-dv-more')).toBeNull();
  expect(container.querySelectorAll('.ui-dv-row').length).toBe(before + 13);
  // Focus goes to the first line that appeared (old line 9).
  await waitFor(() => expect((document.activeElement as HTMLElement).querySelector('.ui-dv-num')?.textContent).toBe('9'));
});

test('context sets how many lines stay; no change folds the whole file', () => {
  const { container, unmount } = view(600, { context: 0 });
  expect(container.querySelectorAll('.ui-dv-more').length).toBe(3);
  unmount();
  const same = view(600, { newText: before });
  expect(same.container.querySelector('.ui-dv-note')?.textContent).toBe('兩個版本相同');
  expect(same.container.querySelector('.ui-dv-more')?.textContent).toBe('顯示 30 行未變更');
});

function copyOf(start: Node, end: Node): string {
  const sel = window.getSelection();
  const range = document.createRange();
  range.setStartBefore(start);
  range.setEndAfter(end);
  sel?.removeAllRanges();
  sel?.addRange(range);
  const data = new DataTransfer();
  const target = start.nodeType === 1 ? (start as Element) : (start.parentElement as Element);
  target.dispatchEvent(new ClipboardEvent('copy', { clipboardData: data, bubbles: true, cancelable: true }));
  sel?.removeAllRanges();
  return data.getData('text/plain');
}

test('copying gives the code only: no line numbers, signs or screen-reader text', () => {
  const { container } = view(600);
  const rows = [...container.querySelectorAll('.ui-dv-row')];
  const del = rows.findIndex((r) => r.classList.contains('is-del'));
  expect(copyOf(rows[del - 1], rows[del + 1])).toBe('int v4 = 4;\nint v5 = 5;\nint v5 = 50;');
  // The browser's own selection text leaves them out too (user-select: none).
  const sel = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(rows[del]);
  sel?.addRange(range);
  expect(sel?.toString().trim()).toBe('int v5 = 5;');
  sel?.removeAllRanges();
});

test('side by side, copying takes the side the selection starts in', () => {
  const { container } = view(900);
  const rows = [...container.querySelectorAll('.ui-dv-row.is-split')];
  const at = rows.findIndex((r) => r.querySelector('.is-del'));
  const start = rows[at - 1].querySelector('[data-side="new"] .ui-dv-code') as HTMLElement;
  expect(copyOf(start, rows[at])).toBe('int v4 = 4;\nint v5 = 50;');
});

test('codeTheme puts data-code-theme on the root, a ui-code-ground surface', () => {
  const { container } = view(600, { codeTheme: 'contrast' });
  const root = container.querySelector('.ui-dv') as HTMLElement;
  expect(root.classList.contains('ui-code-ground')).toBe(true);
  expect(root.getAttribute('data-code-theme')).toBe('contrast');
});

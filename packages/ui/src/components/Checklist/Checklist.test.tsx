import { expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Checklist, type ChecklistGroup } from '../../index';

const onOpen = vi.fn();
const groups: ChecklistGroup[] = [
  {
    id: 'env',
    title: '環境',
    items: [
      { id: 'ssh', title: 'SSH 連線', status: 'passed', result: '連線 38 ms', onOpen },
      { id: 'disk', title: '磁碟空間', status: 'skipped' },
    ],
  },
  {
    id: 'test',
    title: '正確性',
    items: [
      { id: 't1', title: '小測資 1', status: 'failed', result: '第 12 行輸出不同', onOpen },
      { id: 't2', title: '大測資', status: 'running', onOpen },
      { id: 'mem', title: '記憶體用量', status: 'waiting', onOpen },
    ],
  },
];
const row = (name: string) => screen.getAllByRole('listitem').find((li) => li.textContent?.includes(name)) as HTMLElement;

test('counts: passed over all but skipped, failures beside it, per group and overall; the overall count is a live status', () => {
  render(<Checklist label="提交前檢查" groups={groups} />);
  expect(screen.getByRole('group', { name: '提交前檢查' })).toBeTruthy();
  expect(screen.getByRole('status').textContent).toBe('1 / 4 通過，1 失敗');
  expect(screen.getByRole('region', { name: '環境' }).querySelector('.ui-checklist-head')?.textContent).toBe('環境1 / 1 通過');
  expect(screen.getByRole('region', { name: '正確性' }).querySelector('.ui-checklist-head')?.textContent).toBe('正確性0 / 3 通過，1 失敗');
  expect(screen.getByRole('heading', { level: 3, name: '環境' })).toBeTruthy();
  // One segment per counted check, coloured by state.
  const bar = document.querySelector('.ui-checklist-sum .ui-checklist-bar') as HTMLElement;
  expect([...bar.children].map((c) => c.className)).toEqual(['is-passed', 'is-failed', 'is-running', 'is-waiting']);
  expect(bar.getAttribute('aria-hidden')).toBe('true');
  cleanup();
});

test('rows: Badge words, the action named per row (看原因 on failed, 看輸出 otherwise, none while waiting)', () => {
  render(<Checklist groups={groups} />);
  expect(row('SSH 連線').textContent).toContain('通過');
  expect(row('磁碟空間').textContent).toContain('已略過');
  expect(row('大測資').textContent).toContain('執行中');
  expect(screen.getByRole('button', { name: '看原因：小測資 1' })).toBeTruthy();
  screen.getByRole('button', { name: '看輸出：SSH 連線' }).click();
  expect(onOpen).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: '看輸出：大測資' })).toBeTruthy();
  expect(row('記憶體用量').querySelector('button')).toBeNull();
  expect(row('磁碟空間').querySelector('button')).toBeNull();
  cleanup();
});

test('statusLabels, headingLevel and summary={false}', () => {
  render(<Checklist groups={groups} headingLevel={2} summary={false} statusLabels={{ passed: '成功' }} />);
  expect(screen.queryByRole('status')).toBeNull();
  expect(screen.getByRole('heading', { level: 2, name: '正確性' })).toBeTruthy();
  expect(row('SSH 連線').textContent).toContain('成功');
  cleanup();
});

test('wide: one line per row; under 560 px the result goes under the name, the Badge and action stay on the sides', () => {
  const lineOf = (width: number) => {
    render(
      <div style={{ width }}>
        <Checklist groups={groups} />
      </div>,
    );
    const r = row('小測資 1');
    const name = (r.querySelector('.ui-checklist-name') as HTMLElement).getBoundingClientRect();
    const res = (r.querySelector('.ui-checklist-result') as HTMLElement).getBoundingClientRect();
    const badge = (r.querySelector('.ui-badge') as HTMLElement).getBoundingClientRect();
    const btn = (r.querySelector('button') as HTMLElement).getBoundingClientRect();
    cleanup();
    return { sameLine: Math.abs(name.top - res.top) < 4, badgeLeft: badge.right <= name.left, btnRight: btn.left >= Math.max(name.right, res.right) };
  };
  expect(lineOf(820)).toEqual({ sameLine: true, badgeLeft: true, btnRight: true });
  expect(lineOf(360)).toEqual({ sameLine: false, badgeLeft: true, btnRight: true });
});

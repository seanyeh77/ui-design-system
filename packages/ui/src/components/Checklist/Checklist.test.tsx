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
  expect(screen.getByRole('status').textContent).toBe('1 / 4 通過，1 失敗，1 已略過');
  expect(screen.getByRole('region', { name: '環境' }).querySelector('.ui-checklist-head')?.textContent).toBe('環境1 / 1 通過，1 已略過');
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

test('error checks count in the total and are written by their words; statusText and tone change one Badge only', () => {
  const own: ChecklistGroup[] = [
    {
      id: 'g',
      title: '正確性',
      items: [
        { id: '1', title: '一', status: 'passed', statusText: '通過（舊版）' },
        { id: '2', title: '二', status: 'passed', statusText: '最近一次未通過', tone: 'warning' },
        { id: '3', title: '三', status: 'failed' },
        { id: '4', title: '四', status: 'error', onOpen },
        { id: '5', title: '五', status: 'error', statusText: '逾時' },
        { id: '6', title: '六', status: 'error' },
      ],
    },
  ];
  render(<Checklist groups={own} statusLabels={{ error: '評測系統錯誤' }} />);
  expect(screen.getByRole('status').textContent).toBe('2 / 6 通過，1 失敗，2 評測系統錯誤，1 逾時');
  expect(row('一').textContent).toContain('通過（舊版）');
  expect(row('一').querySelector('.ui-badge')?.classList.contains('is-success')).toBe(true);
  expect(row('二').querySelector('.ui-badge')?.classList.contains('is-warning')).toBe(true);
  expect(row('四').querySelector('.ui-badge')?.classList.contains('is-warning')).toBe(true);
  expect(screen.getByRole('button', { name: '看原因：四' })).toBeTruthy();
  const bar = document.querySelector('.ui-checklist-sum .ui-checklist-bar') as HTMLElement;
  expect([...bar.children].map((c) => c.className)).toEqual(['is-passed', 'is-passed', 'is-failed', 'is-error', 'is-error', 'is-error']);
  cleanup();
});

test('bare has no cards; a long state never covers the name, and the names line up, at 760 and 340 px', () => {
  for (const width of [760, 340]) {
    render(
      <div style={{ width }}>
        <Checklist
          bare
          groups={[
            {
              id: 'g',
              title: '正確性',
              items: [
                { id: '1', title: '小測資', status: 'passed' },
                { id: '2', title: '大測資', status: 'error', statusText: '評測系統錯誤而且文字很長很長', result: '主機沒有回應', onOpen },
              ],
            },
          ]}
        />
      </div>,
    );
    const group = document.querySelector('.ui-checklist-group') as HTMLElement;
    expect(getComputedStyle(group).boxShadow).toBe('none');
    expect(getComputedStyle(group).paddingLeft).toBe('0px');
    const lefts = [...document.querySelectorAll('.ui-checklist-row')].map((r) => {
      const main = (r.querySelector('.ui-checklist-main') as HTMLElement).getBoundingClientRect();
      const badge = r.querySelector('.ui-badge') as HTMLElement;
      expect(badge.getBoundingClientRect().right).toBeLessThanOrEqual(main.left);
      expect(badge.scrollWidth).toBeLessThanOrEqual(badge.clientWidth + 1);
      return Math.round(main.left);
    });
    expect(new Set(lefts).size).toBe(1);
    cleanup();
  }
});

test('only skipped checks in a group: 「已略過」, not 「0 / 0 通過」; the overall count says how many were left out', () => {
  render(
    <Checklist
      groups={[
        { id: 'a', title: '環境', items: [{ id: '1', title: '一', status: 'failed' }] },
        {
          id: 'b',
          title: '正確性',
          items: [
            { id: '2', title: '二', status: 'skipped' },
            { id: '3', title: '三', status: 'skipped' },
          ],
        },
      ]}
    />,
  );
  expect(screen.getByRole('status').textContent).toBe('0 / 1 通過，1 失敗，2 已略過');
  const group = screen.getByRole('region', { name: '正確性' });
  expect(group.querySelector('.ui-checklist-head')?.textContent).toBe('正確性已略過');
  expect(group.querySelector('.ui-checklist-bar')).toBeNull();
  cleanup();
});

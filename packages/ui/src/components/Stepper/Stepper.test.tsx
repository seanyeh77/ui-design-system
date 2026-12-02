import { expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Button, Stepper, type StepperStep } from '../../index';

const onUpload = vi.fn();
const steps: StepperStep[] = [
  { id: 'read', title: '了解題目' },
  { id: 'setup', title: '準備環境', status: 'skipped' },
  { id: 'submit', title: '提交程式', description: '上傳程式，系統會編譯並跑小測資。', action: <Button onClick={onUpload}>上傳程式</Button> },
  { id: 'tune', title: '改進效能' },
  { id: 'bench', title: '多節點評測', status: 'locked' },
];
const step = (title: string) => screen.getAllByRole('listitem').find((li) => li.textContent?.includes(title)) as HTMLElement;
const visible = (el: Element) => !!(el as HTMLElement).offsetParent;

test('states come from value, with skipped and locked kept; the current step is aria-current and read in full', () => {
  render(<Stepper label="關卡進度" value="submit" steps={steps} />);
  expect(screen.getByRole('navigation', { name: '關卡進度' })).toBeTruthy();
  expect(step('了解題目').className).toContain('is-done');
  expect(step('準備環境').className).toContain('is-skipped');
  expect(step('提交程式').getAttribute('aria-current')).toBe('step');
  expect(step('改進效能').className).toContain('is-todo');
  expect(step('多節點評測').className).toContain('is-locked');
  expect((step('提交程式').querySelector('.ui-stepper-title') as HTMLElement).textContent).toBe('第 3 步，提交程式');
  expect(step('提交程式').querySelector('.ui-stepper-mark')?.getAttribute('aria-hidden')).toBe('true');
  expect(step('提交程式').textContent).toContain('，目前');
  expect(step('準備環境').textContent).toContain('不適用');
  expect(step('多節點評測').textContent).toContain('未解鎖');
  cleanup();
});

test('horizontal: one line of steps, the current one written out under it with one visible action', () => {
  render(
    <div style={{ width: 860 }}>
      <Stepper value="submit" steps={steps} />
    </div>,
  );
  const tops = screen.getAllByRole('listitem').map((li) => Math.round(li.getBoundingClientRect().top));
  expect(new Set(tops).size).toBe(1);
  expect(visible(document.querySelector('.ui-stepper-now') as Element)).toBe(true);
  expect(document.querySelector('.ui-stepper-now')?.textContent).toContain('第 3 步，提交程式');
  const buttons = screen.getAllByRole('button', { name: '上傳程式' });
  expect(buttons.filter(visible).length).toBe(1);
  // The state word is read out but not shown: the marker shows it.
  expect((step('改進效能').querySelector('.ui-stepper-word') as HTMLElement).getBoundingClientRect().width).toBeLessThanOrEqual(1);
  cleanup();
});

test('under 560 px of its own width: the vertical list, the action in place', () => {
  render(
    <div style={{ width: 360 }}>
      <Stepper value="submit" steps={steps} />
    </div>,
  );
  const tops = screen.getAllByRole('listitem').map((li) => li.getBoundingClientRect().top);
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
  expect(new Set(tops.map(Math.round)).size).toBe(steps.length);
  expect(visible(document.querySelector('.ui-stepper-now') as Element)).toBe(false);
  const shown = screen.getAllByRole('button', { name: '上傳程式' }).filter(visible);
  expect(shown.length).toBe(1);
  expect(step('提交程式').contains(shown[0])).toBe(true);
  expect((step('改進效能').querySelector('.ui-stepper-word') as HTMLElement).getBoundingClientRect().width).toBeGreaterThan(10);
  cleanup();
});

test('orientation vertical: the list at any width', () => {
  render(
    <div style={{ width: 900 }}>
      <Stepper value="submit" steps={steps} orientation="vertical" />
    </div>,
  );
  const tops = screen.getAllByRole('listitem').map((li) => Math.round(li.getBoundingClientRect().top));
  expect(new Set(tops).size).toBe(steps.length);
  cleanup();
});

test('the number sits in the exact middle of its circle', async () => {
  render(<Stepper value="submit" steps={steps} />);
  await document.fonts.ready;
  for (const num of document.querySelectorAll('.ui-stepper-num')) {
    const n = num.getBoundingClientRect();
    const c = (num.parentElement as HTMLElement).getBoundingClientRect();
    // The number's box is trimmed to the digits' height, so its middle is the glyphs' middle.
    expect(n.height).toBeLessThan(c.height * 0.6);
    expect(Math.abs(n.top + n.height / 2 - (c.top + c.height / 2))).toBeLessThanOrEqual(0.5);
    expect(Math.abs(n.left + n.width / 2 - (c.left + c.width / 2))).toBeLessThanOrEqual(0.5);
  }
  cleanup();
});

test('statusLabels replaces the words; a value that is no step warns', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  render(<Stepper value="nope" steps={steps} statusLabels={{ todo: '尚未開始' }} />);
  expect(step('了解題目').textContent).toContain('尚未開始');
  expect(warn).toHaveBeenCalled();
  warn.mockRestore();
  cleanup();
});

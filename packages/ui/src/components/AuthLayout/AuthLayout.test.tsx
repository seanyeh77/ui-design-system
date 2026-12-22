import { afterEach, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { cleanup, render, screen } from '@testing-library/react';
import { AuthLayout, Button, Stepper, type StepperStep } from '../../index';

const steps: StepperStep[] = [
  { id: 'name', title: '名稱' },
  { id: 'data', title: '資料位置' },
  { id: 'key', title: '建立 passkey', description: '不顯示的說明' },
  { id: 'phrase', title: '備援密語', status: 'locked' },
  { id: 'import', title: '匯入資料', status: 'locked' },
  { id: 'done', title: '完成', status: 'locked' },
];
const width = (sel: string) => Math.round((document.querySelector(sel) as HTMLElement).getBoundingClientRect().width);
const dots = () => (document.querySelector('.ui-stepper') as HTMLElement).hasAttribute('data-dots');
const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
const settle = async () => {
  await document.fonts.ready;
  await frames();
};
const rows = () => new Set(screen.getAllByRole('listitem').map((li) => Math.round(li.getBoundingClientRect().top))).size;
afterEach(cleanup);

test('AuthLayout: the card follows the page: steps on one line when wide, markers alone when they do not fit', async () => {
  render(<AuthLayout brand="示範帳本" title="建立 passkey" steps={steps} value="key" />);
  // Down and up again: the card must widen after it was narrow.
  for (const [w, card, onlyDots] of [
    [1280, 820, false],
    [680, 480, true],
    [390, 342, true],
    [1280, 820, false],
  ] as const) {
    await page.viewport(w, 800);
    await settle();
    expect(width('.ui-authcard'), `${w} px`).toBe(card);
    expect(dots(), `${w} px`).toBe(onlyDots);
    expect(rows(), `${w} px`).toBe(1);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(w);
  }
});

test('AuthLayout: few steps stay in the 480 px card; without steps it is 360 px', async () => {
  await page.viewport(1280, 800);
  const { rerender } = render(<AuthLayout title="名稱" steps={steps.slice(0, 2)} value="name" />);
  await settle();
  expect(width('.ui-authcard')).toBe(480);
  expect(dots()).toBe(false);
  // Longer titles later: measured again.
  rerender(<AuthLayout title="名稱" steps={steps} value="name" />);
  await settle();
  expect(width('.ui-authcard')).toBe(820);
  rerender(<AuthLayout title="解鎖" />);
  await settle();
  expect(width('.ui-authcard')).toBe(360);
});

test('AuthLayout: the total is written once, the title is the h1, and a step says its name and state to screen readers', async () => {
  await page.viewport(390, 800);
  render(<AuthLayout title="建立 passkey" steps={steps} value="key" stepsLabel="設定進度" actions={<Button>下一步</Button>} />);
  await settle();
  expect(screen.getByRole('navigation', { name: '設定進度' }).textContent).toContain('第 3 步，共 6 步');
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('建立 passkey');
  expect(screen.queryByText('不顯示的說明')).toBeNull();
  expect(document.querySelector('.ui-stepper-now')).toBeNull();
  const items = screen.getAllByRole('listitem');
  expect(items[2].getAttribute('aria-current')).toBe('step');
  expect(items[3].textContent).toBe('第 4 步，備援密語，未解鎖');
  expect((items[3].querySelector('.ui-stepper-title') as HTMLElement).getBoundingClientRect().width).toBeLessThanOrEqual(1);
});

test('Stepper compact: follows its own width; without compact nothing changes', async () => {
  const at = (w: number, compact: boolean) => (
    <div style={{ width: w }}>
      <Stepper steps={steps} value="key" compact={compact} />
    </div>
  );
  const { rerender } = render(at(900, true));
  await settle();
  expect(dots()).toBe(false);
  rerender(at(300, true));
  await settle();
  expect(dots()).toBe(true);
  expect(rows()).toBe(1);
  rerender(at(300, false));
  await settle();
  expect(dots()).toBe(false);
  expect(rows()).toBe(6);
});

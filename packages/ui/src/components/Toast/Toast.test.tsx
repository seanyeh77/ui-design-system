import { expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { act } from '@testing-library/react';
import { AppShell, Button, Drawer, Toast, Toaster, toast } from '../../index';

test('Toast: a polite status message; the caller times it, so it stays until removed', async () => {
  vi.useFakeTimers();
  try {
    render(<Toast>已刪除 3 筆</Toast>);
    const st = screen.getByRole('status');
    expect(st.textContent).toBe('已刪除 3\u00a0筆');
    // No timer of its own: still there long after 3 s.
    vi.advanceTimersByTime(10_000);
    expect(screen.getByRole('status')).toBe(st);
  } finally {
    vi.useRealTimers();
  }
  // Without actionLabel there is nothing to press.
  expect(screen.queryByRole('button')).toBeNull();
});

test('Toast: 復原 is a button inside the status and runs onAction once per press', async () => {
  const onAction = vi.fn();
  render(
    <Toast actionLabel="復原" onAction={onAction}>
      已刪除 3 筆
    </Toast>,
  );
  const undo = screen.getByRole('button', { name: '復原' });
  expect(screen.getByRole('status').contains(undo)).toBe(true);
  expect(undo.getAttribute('type')).toBe('button');
  const user = userEvent.setup();
  await user.click(undo);
  expect(onAction).toHaveBeenCalledTimes(1);
  // From the keyboard too.
  undo.focus();
  await user.keyboard('{Enter}');
  expect(onAction).toHaveBeenCalledTimes(2);
});

test('Toaster: AppShell shows toasts without setup; a page Toaster takes over, so a toast never shows twice', async () => {
  const nav = [{ items: [{ id: 'a', label: '總覽', icon: 'house' as const }] }];
  const { rerender } = render(
    <AppShell nav={nav} value="a" onNavigate={() => {}} title="總覽">
      <p>內容</p>
    </AppShell>,
  );
  await vi.waitFor(() => expect(screen.getAllByRole('region', { name: '通知' })).toHaveLength(1));
  rerender(
    <AppShell nav={nav} value="a" onNavigate={() => {}} title="總覽">
      <Toaster />
    </AppShell>,
  );
  await vi.waitFor(() => expect(screen.getAllByRole('region', { name: '通知' })).toHaveLength(1));
  act(() => {
    toast('已儲存');
  });
  await vi.waitFor(() => expect(screen.getAllByText('已儲存')).toHaveLength(1));
  toast.close();
});

test('toast(): a plain message in the Toaster, inside a live region that was there before it, gone after 3 s', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  try {
    render(<Toaster />);
    // The region exists before any toast: screen readers read what is added to it.
    const region = screen.getByRole('region', { name: '通知' });
    expect(region.getAttribute('aria-live')).toBe('polite');
    act(() => {
      toast('已儲存');
    });
    expect(region.textContent).toContain('已儲存');
    await act(async () => {
      vi.advanceTimersByTime(2500);
    });
    expect(region.textContent).toContain('已儲存');
    await act(async () => {
      vi.advanceTimersByTime(1500);
    });
    await vi.waitFor(() => expect(region.textContent).not.toContain('已儲存'));
  } finally {
    vi.useRealTimers();
    toast.close();
  }
});

test('toast() with an undo action: stays past 3 s, names Ctrl Z, and Ctrl Z runs it once', async () => {
  const onAction = vi.fn();
  render(<Toaster />);
  act(() => {
    toast('已刪除 3 筆', { action: { label: '復原', onAction, undo: true } });
  });
  const undo = await screen.findByRole('button', { name: /復原/ });
  expect(undo.textContent).toMatch(/Z/);
  expect(undo.getAttribute('aria-keyshortcuts')).toMatch(/\+Z$/);
  await new Promise((r) => setTimeout(r, 3500));
  expect(screen.getByRole('button', { name: /復原/ })).toBeTruthy();
  const user = userEvent.setup();
  const mac = /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);
  await user.keyboard(mac ? '{Meta>}z{/Meta}' : '{Control>}z{/Control}');
  expect(onAction).toHaveBeenCalledTimes(1);
  await vi.waitFor(() => expect(screen.queryByRole('button', { name: /復原/ })).toBeNull());
  toast.close();
});

test('toast() tone danger: a danger icon and an urgent announcement', async () => {
  render(<Toaster />);
  act(() => {
    toast('儲存失敗：網路中斷，請稍後再試', { tone: 'danger' });
  });
  await vi.waitFor(() => expect(document.querySelector('.ui-toast.is-danger')).toBeTruthy());
  toast.close();
});

test.each([
  ['beside', 400],
  ['above the footer of', 390],
])('a toast stands %s an open drawer and can be pressed; the drawer stays open', async (_, width) => {
  const was = [innerWidth, innerHeight] as const;
  await page.viewport(width === 400 ? 1280 : 390, 800);
  const onAction = vi.fn();
  render(
    <>
      <Toaster />
      <Drawer defaultOpen title="編輯" width={width} actions={<Button variant="primary">儲存</Button>}>
        內容
      </Drawer>
    </>,
  );
  await screen.findByRole('dialog', { name: '編輯' });
  act(() => {
    toast('已刪除 3 筆', { action: { label: '復原', onAction, undo: true } });
  });
  const undo = await vi.waitFor(() => {
    const b = document.querySelector<HTMLElement>('.ui-toast-action');
    if (!b) throw new Error('no toast yet');
    return b;
  });
  await new Promise((r) => setTimeout(r, 700));
  const t = (document.querySelector('.ui-toaster > .ui-toast') as HTMLElement).getBoundingClientRect();
  const block = (document.querySelector(width === 400 ? '.ui-drawer' : '.ui-drawer-foot') as HTMLElement).getBoundingClientRect();
  if (width === 400) expect(t.right).toBeLessThanOrEqual(block.left);
  else expect(t.bottom).toBeLessThanOrEqual(block.top);
  expect(t.left).toBeGreaterThanOrEqual(0);
  // Reached by the pointer and by a screen reader, though the drawer is modal.
  expect(undo.closest('[inert], [aria-hidden="true"]')).toBeNull();
  const b = undo.getBoundingClientRect();
  expect(undo.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))).toBe(true);
  await userEvent.click(undo);
  expect(onAction).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('dialog', { name: '編輯' })).toBeTruthy();
  toast.close();
  await page.viewport(...was);
});

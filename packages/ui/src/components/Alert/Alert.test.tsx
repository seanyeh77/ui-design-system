import { expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { Alert } from './Alert';

test('Alert: danger is announced at once (role alert); info, success and warning are a status', () => {
  const { rerender } = render(<Alert title="已同步" />);
  expect(screen.getByRole('status')).toHaveClass('ui-alert', 'ui-alert-info');
  for (const tone of ['success', 'warning'] as const) {
    rerender(<Alert tone={tone} title="提示" />);
    expect(screen.getByRole('status')).toHaveClass(`ui-alert-${tone}`);
    expect(screen.queryByRole('alert')).toBeNull();
  }
  rerender(<Alert tone="danger" title="無法連線" />);
  expect(screen.getByRole('alert')).toHaveClass('ui-alert-danger');
  expect(screen.queryByRole('status')).toBeNull();
});

test('Alert: title and body inside the region, each only when given', () => {
  const { rerender, container } = render(
    <Alert tone="warning" title="憑證 3 天後到期">
      到期後 api-gateway 會拒絕連線。
    </Alert>,
  );
  const region = screen.getByRole('status');
  expect(region.querySelector('.ui-alert-title')).toHaveTextContent('憑證 3 天後到期');
  expect(region.querySelector('.ui-alert-body')).toHaveTextContent('到期後 api-gateway 會拒絕連線。');
  rerender(<Alert tone="warning">只有內文</Alert>);
  expect(container.querySelector('.ui-alert-title')).toBeNull();
  rerender(<Alert tone="warning" title="只有標題" />);
  expect(container.querySelector('.ui-alert-body')).toBeNull();
});

test('Alert: the action is a button named by its verb that calls onAction', async () => {
  const onAction = vi.fn();
  render(<Alert tone="danger" title="同步失敗" actionLabel="重試" onAction={onAction} />);
  const action = screen.getByRole('button', { name: '重試' });
  expect(action).toHaveClass('ui-btn', 'ui-btn-secondary', 'ui-alert-action');
  await userEvent.click(action);
  expect(onAction).toHaveBeenCalledTimes(1);
});

test('Alert: info and success can be closed with onDismiss; warning and danger cannot', async () => {
  const onDismiss = vi.fn();
  const { rerender } = render(<Alert tone="info" title="新版本" onDismiss={onDismiss} />);
  await userEvent.click(screen.getByRole('button', { name: '關閉提示' }));
  expect(onDismiss).toHaveBeenCalledTimes(1);
  rerender(<Alert tone="success" title="已儲存" onDismiss={onDismiss} />);
  expect(screen.getByRole('button', { name: '關閉提示' })).toBeInTheDocument();
  for (const tone of ['warning', 'danger'] as const) {
    rerender(<Alert tone={tone} title="問題" onDismiss={onDismiss} />);
    expect(screen.queryByRole('button', { name: '關閉提示' })).toBeNull();
  }
  rerender(<Alert tone="info" title="沒有 onDismiss" />);
  expect(screen.queryByRole('button')).toBeNull();
});

test('Alert: the 40 px action sits at the right end of the text row; under the text when the alert is narrow; no stripe', () => {
  const { container } = render(
    <div style={{ width: 600 }}>
      <Alert tone="info" title="新版本" actionLabel="更新" onAction={() => {}} onDismiss={() => {}} />
      <Alert tone="warning" title="憑證快到期" actionLabel="更新" onAction={() => {}}>
        請在 30 天內更新。
      </Alert>
      <div style={{ width: 360 }}>
        <Alert tone="danger" title="同步失敗" actionLabel="重試" onAction={() => {}}>
          網路中斷。
        </Alert>
      </div>
    </div>,
  );
  const alerts = Array.from(container.querySelectorAll<HTMLElement>('.ui-alert'));
  const [a, b, c] = Array.from(container.querySelectorAll('.ui-alert-action')).map((el) => el.getBoundingClientRect());
  expect(a.height).toBe(40);
  // Wide: beside the text, at the right end, the alert no taller than the button and its padding.
  const body = (alerts[1].querySelector('.ui-alert-content') as HTMLElement).getBoundingClientRect();
  expect(b.left).toBeGreaterThanOrEqual(body.right);
  expect(Math.round(alerts[1].getBoundingClientRect().right - b.right)).toBe(16);
  expect(alerts[0].getBoundingClientRect().height).toBeLessThanOrEqual(64);
  // Narrow: under the text, lined up with it.
  const narrow = (alerts[2].querySelector('.ui-alert-content') as HTMLElement).getBoundingClientRect();
  expect(c.top).toBeGreaterThanOrEqual(narrow.bottom);
  expect(c.left).toBe(narrow.left);
  expect(getComputedStyle(container.querySelector('.ui-alert') as Element, '::before').content).toBe('none');
});

test('Alert: the ✕ is centred on the action button, and its box ends where an action ends without ✕', () => {
  const { container } = render(
    <div style={{ width: 720 }}>
      <Alert tone="info" title="有新版本" actionLabel="重新整理" onAction={() => {}} onDismiss={() => {}}>
        重新整理後套用。
      </Alert>
      <Alert tone="warning" title="憑證即將到期" actionLabel="更新憑證" onAction={() => {}}>
        7 天後到期。
      </Alert>
    </div>,
  );
  const [a, b] = [...container.querySelectorAll<HTMLElement>('.ui-alert')];
  const act = (a.querySelector('.ui-alert-action') as HTMLElement).getBoundingClientRect();
  const close = (a.querySelector('.ui-alert-close') as HTMLElement).getBoundingClientRect();
  expect(Math.abs(act.top + act.height / 2 - (close.top + close.height / 2))).toBeLessThanOrEqual(1);
  expect(Math.abs(close.right - (b.querySelector('.ui-alert-action') as HTMLElement).getBoundingClientRect().right)).toBeLessThanOrEqual(1);
});

test('Alert: a long path in the title or the body breaks instead of being cut', () => {
  const long = '不符：/floors/0/rounds/143/zones/0/temp_c/another/very/long/segment：必須是數字';
  const { container } = render(
    <div style={{ width: 304 }}>
      <Alert tone="danger" title={long}>
        {long}
      </Alert>
    </div>,
  );
  const alert = container.querySelector('.ui-alert') as HTMLElement;
  expect(alert.scrollWidth).toBeLessThanOrEqual(alert.clientWidth);
});

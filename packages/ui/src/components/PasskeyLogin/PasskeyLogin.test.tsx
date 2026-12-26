import * as React from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { PasskeyLogin } from '../../index';

const button = (name: string) => screen.getByRole('button', { name });
afterEach(cleanup);

test('PasskeyLogin: the passkey button, and a code view in the same card with focus in its field', async () => {
  const onPasskey = vi.fn();
  render(<PasskeyLogin onPasskey={onPasskey} onCode={() => {}} />);
  const user = userEvent.setup();
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('登入');
  expect(screen.getByText('或')).toBeTruthy();
  await user.click(button('用 passkey 登入'));
  expect(onPasskey).toHaveBeenCalledTimes(1);
  await user.click(button('使用登入碼'));
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('輸入登入碼');
  expect(document.activeElement).toBe(screen.getByLabelText('登入碼'));
  await user.click(button('返回'));
  expect(document.activeElement).toBe(button('使用登入碼'));
});

test('PasskeyLogin: a code of the wrong length is not sent; pasted spaces and hyphens are dropped', async () => {
  const onCode = vi.fn();
  render(<PasskeyLogin onPasskey={() => {}} onCode={onCode} />);
  const user = userEvent.setup();
  await user.click(button('使用登入碼'));
  const field = screen.getByLabelText('登入碼') as HTMLInputElement;
  await user.type(field, '12a4{Enter}');
  expect(onCode).not.toHaveBeenCalled();
  expect(screen.getByText('登入碼是 6 位數字，例如 123456')).toBeTruthy();
  expect(field.getAttribute('aria-invalid')).toBe('true');
  await user.clear(field);
  await user.click(field);
  await user.paste('123 4-56');
  await user.keyboard('{Enter}');
  expect(onCode).toHaveBeenCalledWith('123456');
});

test('PasskeyLogin: errors from the check; a code error takes focus and is gone after 「返回」, and shows again when sent again', async () => {
  const props = { onPasskey: () => {}, onCode: () => {} };
  const { rerender } = render(<PasskeyLogin {...props} error={{ passkey: '沒有完成驗證，請再試一次。' }} />);
  const user = userEvent.setup();
  expect(screen.getByRole('alert').textContent).toContain('沒有完成驗證');
  rerender(<PasskeyLogin {...props} />);
  await user.click(button('使用登入碼'));
  await user.type(screen.getByLabelText('登入碼'), '111111');
  await user.click(button('登入'));
  const wrong = { code: '登入碼不正確，請重新產生一組。' };
  rerender(<PasskeyLogin {...props} error={wrong} />);
  expect(document.activeElement).toBe(screen.getByLabelText('登入碼'));
  expect(screen.getByText(wrong.code)).toBeTruthy();
  await user.click(button('返回'));
  await user.click(button('使用登入碼'));
  expect(screen.queryByText(wrong.code)).toBeNull();
  await user.type(screen.getByLabelText('登入碼'), '222222{Enter}');
  expect(screen.getByText(wrong.code)).toBeTruthy();
});

test('PasskeyLogin: action names the page and its buttons; loading ignores presses; no onCode, no code button', async () => {
  const onPasskey = vi.fn();
  render(<PasskeyLogin action="解鎖" onPasskey={onPasskey} loading />);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('解鎖');
  expect(screen.queryByText('或')).toBeNull();
  await userEvent.setup().click(button('用 passkey 解鎖'));
  expect(onPasskey).not.toHaveBeenCalled();
  expect(screen.getAllByRole('button').length).toBe(1);
});

test('PasskeyLogin: codeFormat="alphanumeric" sends letters as typed; the wrong length says how many it has', async () => {
  const onCode = vi.fn();
  render(<PasskeyLogin onPasskey={() => {}} onCode={onCode} codeLength={8} codeFormat="alphanumeric" />);
  const user = userEvent.setup();
  await user.click(button('使用登入碼'));
  const field = screen.getByLabelText('登入碼') as HTMLInputElement;
  expect(field.inputMode).not.toBe('numeric');
  await user.type(field, 'aB3{Enter}');
  expect(onCode).not.toHaveBeenCalled();
  expect(screen.getByText('登入碼是 8 個英文字母或數字，目前是 3 個字')).toBeTruthy();
  await user.clear(field);
  await user.click(field);
  await user.paste('aB3d-e5G7');
  await user.keyboard('{Enter}');
  expect(onCode).toHaveBeenCalledWith('aB3de5G7');
});

test('PasskeyLogin: title, a description with an element, and children under the buttons but not in the code view', async () => {
  render(
    <PasskeyLogin action="解鎖" title="解鎖金庫" description={<b>說明</b>} onPasskey={() => {}} onCode={() => {}}>
      <button type="button">稍後</button>
    </PasskeyLogin>,
  );
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('解鎖金庫');
  expect(button('用 passkey 解鎖')).toBeTruthy();
  expect(screen.getByText('說明').tagName).toBe('B');
  expect(button('使用登入碼').compareDocumentPosition(button('稍後')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  await userEvent.setup().click(button('使用登入碼'));
  expect(screen.queryByRole('button', { name: '稍後' })).toBeNull();
});

test('PasskeyLogin: a passkey that never answers keeps its own button busy, not the code view', async () => {
  const onPasskey = vi.fn();
  const onCode = vi.fn();
  function App() {
    const [busy, setBusy] = React.useState(false);
    return (
      <PasskeyLogin
        loading={busy}
        onPasskey={() => {
          setBusy(true);
          onPasskey();
        }}
        onCode={(code) => {
          setBusy(true);
          onCode(code);
        }}
      />
    );
  }
  render(<App />);
  const user = userEvent.setup();
  await user.click(button('用 passkey 登入'));
  await user.click(button('用 passkey 登入'));
  expect(onPasskey).toHaveBeenCalledTimes(1);
  await user.click(button('使用登入碼'));
  await user.type(screen.getByLabelText('登入碼'), '123456{Enter}');
  expect(onCode).toHaveBeenCalledTimes(1);
  // The code is on its way now: a second Enter does not send it again.
  await user.keyboard('{Enter}');
  expect(onCode).toHaveBeenCalledTimes(1);
});

test('PasskeyLogin: error.passkey with a tone and a title', () => {
  render(<PasskeyLogin onPasskey={() => {}} error={{ passkey: { tone: 'warning', title: '請重新登入', text: '登入已過期。' } }} />);
  const alert = screen.getByRole('status');
  expect(alert.className).toContain('ui-alert-warning');
  expect(alert.textContent).toBe('請重新登入登入已過期。');
});

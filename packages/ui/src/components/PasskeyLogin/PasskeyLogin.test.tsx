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

import { expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { SignupCard } from '../../index';

const described = (el: HTMLElement) =>
  (el.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent)
    .join(' ')
    // Numbers and their unit are joined by a no-break space.
    .replace(/\s/g, ' ');

test('SignupCard: the password rule shows from the start; each field says what is wrong; a good form is sent trimmed', async () => {
  const onSubmit = vi.fn();
  render(<SignupCard onSubmit={onSubmit} />);
  const user = userEvent.setup();
  const name = screen.getByLabelText('名稱');
  const mail = screen.getByLabelText('Email');
  const pw = screen.getByLabelText('密碼');
  expect(pw.getAttribute('autocomplete')).toBe('new-password');
  expect(described(pw)).toBe('至少 8 個字元');
  await user.click(screen.getByRole('button', { name: '註冊' }));
  expect([name, mail, pw].map(described)).toEqual(['請輸入名稱', '請輸入 Email', '請輸入密碼 至少 8 個字元']);
  expect(document.activeElement).toBe(name);
  await user.type(name, ' 小明 ');
  await user.type(mail, 'ming@example.com');
  await user.type(pw, 'short{Enter}');
  expect(onSubmit).not.toHaveBeenCalled();
  expect(described(pw)).toBe('還不到 8 個字元 至少 8 個字元');
  expect(document.activeElement).toBe(pw);
  await user.type(pw, 'er-one{Enter}');
  expect(onSubmit).toHaveBeenCalledWith({ name: '小明', email: 'ming@example.com', password: 'shorter-one' });
});

test('SignupCard: an error from the server shows under its field and takes focus', () => {
  const { rerender } = render(<SignupCard onSubmit={() => {}} />);
  rerender(<SignupCard onSubmit={() => {}} error={{ email: '這個 Email 已經註冊，請直接登入。' }} />);
  const mail = screen.getByLabelText('Email');
  expect(described(mail)).toBe('這個 Email 已經註冊，請直接登入。');
  expect(document.activeElement).toBe(mail);
});

test('SignupCard defaultValue: the name and email come back filled, the password does not', async () => {
  const onSubmit = vi.fn();
  render(<SignupCard onSubmit={onSubmit} defaultValue={{ name: '小明', email: 'ming@example.con' }} />);
  const mail = screen.getByLabelText('Email') as HTMLInputElement;
  expect([(screen.getByLabelText('名稱') as HTMLInputElement).value, mail.value]).toEqual(['小明', 'ming@example.con']);
  expect((screen.getByLabelText('密碼') as HTMLInputElement).value).toBe('');
  const user = userEvent.setup();
  await user.type(mail, '{Backspace}m');
  await user.type(screen.getByLabelText('密碼'), 'long-enough{Enter}');
  expect(onSubmit).toHaveBeenCalledWith({ name: '小明', email: 'ming@example.com', password: 'long-enough' });
});

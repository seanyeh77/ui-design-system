import { expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render, screen } from '@testing-library/react';
import { Menu } from '../../index';

test('text: a text button with a caret, not a second ⋯; header: a line at the top of the menu', async () => {
  render(<Menu text="助教" label="切換角色，目前是助教" header="切換角色" items={[{ label: '學生' }, { label: '助教' }]} />);
  const btn = screen.getByRole('button', { name: '切換角色，目前是助教' });
  expect(btn.textContent).toBe('助教');
  expect(btn.querySelector('svg')).toBeTruthy();
  expect(btn.classList.contains('ui-iconbtn')).toBe(false);
  await userEvent.click(btn);
  const menu = await screen.findByRole('menu');
  expect(menu.querySelector('.ui-menu-header')?.textContent).toBe('切換角色');
  expect(screen.getAllByRole('menuitem').length).toBe(2);
});

test('trigger: your own content (an avatar), named by label', () => {
  render(<Menu trigger={<span className="avatar">王</span>} label="王小明 的帳號選單" items={[{ label: '登出' }]} />);
  const btn = screen.getByRole('button', { name: '王小明 的帳號選單' });
  expect(btn.querySelector('.avatar')?.textContent).toBe('王');
});

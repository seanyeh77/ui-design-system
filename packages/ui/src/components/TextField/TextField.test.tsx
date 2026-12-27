import * as React from 'react';
import { expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { TextField } from '../../index';

test('TextField: the error node exists only while there is an error; a new error is a new alert node', () => {
  const { container, rerender } = render(<TextField label="名稱" hint="最多 40 個字" />);
  const input = screen.getByLabelText('名稱');
  expect(screen.queryByRole('alert')).toBeNull();
  expect(document.getElementById(input.getAttribute('aria-describedby') ?? '')?.textContent).toBe('最多 40\u00a0個字');
  rerender(<TextField label="名稱" hint="最多 40 個字" error="名稱不能空白，請輸入名稱。" />);
  const first = screen.getByRole('alert');
  expect(first.textContent).toBe('名稱不能空白，請輸入名稱。');
  // The error first, then the hint, which stays.
  expect(
    input
      .getAttribute('aria-describedby')
      ?.split(' ')
      .map((id) => document.getElementById(id)?.textContent),
  ).toEqual([first.textContent, '最多 40\u00a0個字']);
  expect(input.getAttribute('aria-invalid')).toBe('true');
  // The same error again: the same node, not announced twice.
  rerender(<TextField label="名稱" hint="最多 40 個字" error="名稱不能空白，請輸入名稱。" />);
  expect(screen.getByRole('alert')).toBe(first);
  // A different error: inserted anew, so it is announced.
  rerender(<TextField label="名稱" hint="最多 40 個字" error="名稱太長，請刪到 40 個字以內。" />);
  expect(screen.getByRole('alert')).not.toBe(first);
  rerender(<TextField label="名稱" hint="最多 40 個字" />);
  expect(screen.queryByRole('alert')).toBeNull();
  expect(container.querySelector('.ui-field-error')).toBeNull();
});

test('prefix, suffix and unit: muted text inside the one frame, read with the description; the unit follows the text', async () => {
  const user = userEvent.setup();
  render(
    <>
      <TextField label="月預算" prefix="NT$" suffix="元" />
      <TextField label="儲存空間" unit="GB" />
    </>,
  );
  const budget = screen.getByRole('textbox', { name: '月預算' });
  expect(
    budget
      .getAttribute('aria-describedby')
      ?.split(' ')
      .map((id) => document.getElementById(id)?.textContent),
  ).toEqual(['NT$', '元']);
  const box = budget.closest('.ui-field-box') as HTMLElement;
  const pre = box.querySelector('.ui-field-affix') as HTMLElement;
  expect(pre.getBoundingClientRect().right).toBeLessThanOrEqual(budget.getBoundingClientRect().left);
  expect(getComputedStyle(box).boxShadow).toContain('inset');
  expect(getComputedStyle(budget).borderTopStyle).toBe('none');
  // The input is the whole box: its touch target.
  expect(budget.getBoundingClientRect().height).toBe(box.getBoundingClientRect().height);
  const size = screen.getByRole('textbox', { name: '儲存空間' });
  const unit = () => (size.closest('.ui-field-box') as HTMLElement).querySelector('.ui-field-unitline .ui-field-affix') as HTMLElement;
  const x0 = unit().getBoundingClientRect().left;
  await user.type(size, '1200');
  expect(unit().getBoundingClientRect().left).toBeGreaterThan(x0 + 20);
  // A focus ring around the whole frame.
  expect(getComputedStyle(size.closest('.ui-field-box') as HTMLElement).outlineStyle).toBe('solid');
});

test('a press on the prefix, suffix or unit text focuses the input', () => {
  render(
    <>
      <TextField label="金額" prefix="NT$" suffix="元" />
      <TextField label="容量" unit="GB" />
      <TextField label="停用" prefix="US$" disabled />
    </>,
  );
  const press = (el: Element | null | undefined) => {
    const ev = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 });
    if (!el) throw new Error('no element to press');
    el.dispatchEvent(ev);
    return ev;
  };
  const blur = () => (document.activeElement as HTMLElement | null)?.blur();
  const amount = screen.getByLabelText('金額');
  for (const text of ['NT$', '元']) {
    blur();
    const ev = press(screen.getByText(text, { selector: '.ui-field-affix' }));
    expect(ev.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(amount);
  }
  const size = screen.getByLabelText('容量');
  blur();
  press(size.closest('.ui-field')?.querySelector('.ui-field-unitline .ui-field-affix'));
  expect(document.activeElement).toBe(size);
  // A press on the input itself keeps its default (caret placement); a disabled field does nothing.
  expect(press(size).defaultPrevented).toBe(false);
  blur();
  const off = screen.getByLabelText('停用');
  press(off.closest('.ui-field')?.querySelector('.ui-field-affix'));
  expect(document.activeElement).not.toBe(off);
});

test('type="password": a button shows the text; pressing it leaves the text and does not send the form', async () => {
  const { userEvent } = await import('@testing-library/user-event');
  let sent = 0;
  const { container, getByLabelText, getByRole } = render(
    <form
      onSubmit={(e) => {
        e.preventDefault();
        sent++;
      }}
    >
      <TextField label="新密碼" type="password" autoComplete="new-password" hint="至少 8 個字元" labelEnd={<a href="#x">忘記密碼</a>} />
    </form>,
  );
  const input = getByLabelText('新密碼') as HTMLInputElement;
  const user = userEvent.setup();
  await user.type(input, 'secret');
  expect(input.type).toBe('password');
  await user.click(getByRole('button', { name: '顯示密碼' }));
  expect(input.type).toBe('text');
  expect(input.value).toBe('secret');
  expect(sent).toBe(0);
  // The link sits on the label's line, at the field's right edge.
  const link = container.querySelector('a') as HTMLElement;
  const field = container.querySelector('.ui-field') as HTMLElement;
  expect(Math.round(link.getBoundingClientRect().right)).toBe(Math.round(field.getBoundingClientRect().right));
});

test('a unit, prefix or suffix that comes and goes keeps the input: its focus and caret stay', async () => {
  const user = userEvent.setup();
  function App({ none }: { none?: string }) {
    const [v, setV] = React.useState('');
    return <TextField label="時間" value={v} onChange={setV} unit={v ? '分' : none} prefix={v ? '約' : undefined} suffix={v ? '內' : undefined} />;
  }
  for (const none of ['', undefined]) {
    const { unmount } = render(<App none={none} />);
    const input = screen.getByRole<HTMLInputElement>('textbox', { name: '時間' });
    await user.click(input);
    await user.keyboard('75');
    expect(screen.getByRole('textbox', { name: '時間' })).toBe(input);
    expect(input.value).toBe('75');
    expect(document.activeElement).toBe(input);
    unmount();
  }
});

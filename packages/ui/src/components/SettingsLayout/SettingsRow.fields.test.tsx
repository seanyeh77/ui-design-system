// Kura: ThemePicker and AccentPicker in a SettingsRow showed 「主題」「強調色」 twice (the row's and their own).
import * as React from 'react';
import { expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from 'vitest/browser';
import { AccentPicker, Checkbox, Select, SettingsRow, SettingsSection, Switch, ThemePicker } from '../../index';

/** Visible elements whose own text is exactly t. */
const shown = (root: Element, t: string) =>
  [...root.querySelectorAll<HTMLElement>('*')].filter(
    (el) =>
      [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim() === t) &&
      el.getBoundingClientRect().width > 1 &&
      !el.closest('.ui-visually-hidden'),
  );

test('in a SettingsRow a field says its name once (the row text); screen readers still get its own label', async () => {
  const { container } = render(
    <SettingsSection title="外觀">
      <SettingsRow label="主題">
        <ThemePicker value="auto" onChange={() => {}} />
      </SettingsRow>
      <SettingsRow label="強調色">
        <AccentPicker value="#2457d6" onChange={() => {}} />
      </SettingsRow>
      <SettingsRow label="語言">
        <Select label="語言" value="zh" options={[{ value: 'zh', label: '繁體中文' }]} onChange={() => {}} />
      </SettingsRow>
      <SettingsRow label="寄每週摘要">
        <Checkbox label="寄每週摘要" checked={false} onChange={() => {}} />
      </SettingsRow>
    </SettingsSection>,
  );
  for (const t of ['主題', '強調色', '語言', '寄每週摘要']) expect(shown(container, t).length, t).toBe(1);
  expect(screen.getByRole('radiogroup', { name: '主題' })).toBeTruthy();
  expect(screen.getByRole('radiogroup', { name: '強調色' })).toBeTruthy();
  expect(screen.getByRole('checkbox', { name: '寄每週摘要' })).toBeTruthy();
});

test('a row around choices is not a <label>: a click on its text does not pick the first choice; a Switch row still toggles', async () => {
  let theme = 'dark';
  let on = false;
  render(
    <>
      <SettingsRow label="主題">
        <ThemePicker value={theme as 'dark'} onChange={(v) => (theme = v)} />
      </SettingsRow>
      <SettingsRow label="部署失敗時寄 Email">
        <Switch label="部署失敗時寄 Email" checked={on} onChange={(v) => (on = v)} />
      </SettingsRow>
    </>,
  );
  await userEvent.click(screen.getByText('主題', { selector: '.ui-settings-rowlabel' }));
  expect(theme).toBe('dark');
  await userEvent.click(screen.getByText('部署失敗時寄 Email', { selector: '.ui-settings-rowlabel' }));
  expect(on).toBe(true);
});

test('AccentPicker: no hint under the code field until the code is wrong', async () => {
  const { container } = render(<AccentPicker value="#2457d6" onChange={() => {}} />);
  // Spaces of any kind (the text has no-break ones around the figure).
  const text = () => (container.textContent ?? '').replace(/\s/g, ' ');
  expect(text()).not.toContain('輸入 # 加 6 碼');
  const input = screen.getByRole('textbox', { name: '自訂強調色（色碼）' });
  await userEvent.type(input, '#12');
  input.blur();
  await expect.poll(text).toContain('色碼格式不正確，請輸入 # 加 6 碼');
});

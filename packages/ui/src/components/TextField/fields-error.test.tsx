import type * as React from 'react';
import { expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DatePicker, DateRangePicker, LoginCard, MultiSelect, Select, TextArea, TextField } from '../../index';

// One error pattern for every field type: the red border, the warning icon in the field, and the error beside
// the label as an alert that the field points to (aria-describedby).

const danger = () => {
  const probe = document.createElement('span');
  probe.style.color = 'var(--danger)';
  document.body.append(probe);
  const c = getComputedStyle(probe).color;
  probe.remove();
  return c;
};

const cases: [string, () => React.ReactElement, string][] = [
  ['TextField', () => <TextField label="名稱" error="請填寫名稱" />, '.ui-input'],
  ['TextArea', () => <TextArea label="說明" value="" onChange={() => {}} error="請寫下退款原因" />, '.ui-textarea'],
  ['Select', () => <Select label="部門" options={[{ value: 'a', label: '研發' }]} error="請選擇部門" />, '.ui-select-trigger'],
  ['Select searchable', () => <Select label="部門" searchable options={[{ value: 'a', label: '研發' }]} error="請選擇部門" />, '.ui-select-trigger'],
  ['MultiSelect', () => <MultiSelect label="標籤" options={[{ value: 'a', label: '急件' }]} value={[]} onChange={() => {}} error="至少選一個標籤" />, '.ui-ms'],
  ['DatePicker', () => <DatePicker label="開始日期" value={null} onChange={() => {}} error="請選擇開始日期" />, '.ui-datefield'],
  ['LoginCard password', () => <LoginCard onSubmit={() => {}} error={{ password: '密碼不正確，請再試一次' }} />, '.has-error .ui-field-box'],
];

test.each(cases)('%s with an error: red border, warning icon in the field, the message as an alert the field points to', (_, el, box) => {
  const { container } = render(el());
  const frame = container.querySelector(box) as HTMLElement;
  expect(frame, box).not.toBeNull();
  const cs = getComputedStyle(frame);
  // A box with a button or affix draws its frame as an inset shadow, the others as a border.
  if (frame.matches('.has-affix')) expect(cs.boxShadow).toContain(danger());
  else expect(cs.borderTopColor).toBe(danger());
  // The icon sits inside the field (the box itself or the wrapper it shares with the input).
  const icon = (frame.querySelector('.ui-field-icon') ?? frame.closest('.ui-field-box')?.querySelector('.ui-field-icon')) as HTMLElement | null;
  if (!icon) throw new Error('no warning icon');
  const ir = icon.getBoundingClientRect();
  const fr = frame.getBoundingClientRect();
  expect(ir.left >= fr.left && ir.right <= fr.right && ir.top >= fr.top && ir.bottom <= fr.bottom).toBe(true);
  // LoginCard moves focus to the invalid field instead, so its message is not an alert (one message at a time).
  const alert = container.querySelector(_ === 'LoginCard password' ? '.ui-field-error' : '[role="alert"].ui-field-error') as HTMLElement;
  expect(alert, 'message').not.toBeNull();
  const invalid = container.querySelector('[aria-invalid="true"]') as HTMLElement;
  expect(invalid, 'aria-invalid').not.toBeNull();
  expect((invalid.getAttribute('aria-describedby') ?? '').split(' ')).toContain(alert.id);
});

const LONG = '這個網址已經有別的關卡在用，請換一個，例如 `first-container-2`。如果要沿用舊的網址，請先到那一關改掉它的網址，再回來儲存';
const sized: [string, (error?: string) => React.ReactElement][] = [
  ['TextField', (error) => <TextField label="名稱" required error={error} />],
  ['TextField with a hint', (error) => <TextField label="名稱" hint="最多 40 個字" error={error} />],
  ['TextField with labelEnd', (error) => <TextField label="名稱" labelEnd={<a href="#x">說明</a>} error={error} />],
  ['TextArea', (error) => <TextArea label="說明" hint="寫給審核者" value="" onChange={() => {}} error={error} />],
  ['Select', (error) => <Select label="部門" options={[{ value: 'a', label: '研發' }]} error={error} />],
  ['MultiSelect', (error) => <MultiSelect label="標籤" options={[]} value={[]} onChange={() => {}} error={error} />],
  ['DatePicker', (error) => <DatePicker label="日期" value={null} onChange={() => {}} error={error} />],
  ['DateRangePicker', (error) => <DateRangePicker label="期間" value={[null, null]} onChange={() => {}} error={error} />],
];

test.each(sized)('%s: an error of any length changes no size', (_, el) => {
  const box = (error?: string) => (
    <div style={{ width: 358 }}>
      <div data-testid="fit" style={{ width: 'fit-content', minWidth: 300 }}>
        {el(error)}
      </div>
    </div>
  );
  const { rerender } = render(box());
  const size = () => {
    const r = screen.getByTestId('fit').getBoundingClientRect();
    return [r.width, r.height];
  };
  const before = size();
  for (const error of ['已經有人使用', LONG]) {
    rerender(box(error));
    expect(size(), error).toEqual(before);
  }
});

test('a cut error shows all of it on a press; one that fits has no button', async () => {
  const { rerender } = render(
    <div style={{ width: 358 }}>
      <TextField label="網址代稱" error="已經有關卡使用" />
    </div>,
  );
  expect(screen.queryByRole('button')).toBeNull();
  rerender(
    <div style={{ width: 358 }}>
      <TextField label="網址代稱" error={LONG} />
    </div>,
  );
  screen.getByRole('button', { name: '顯示完整的錯誤' }).click();
  expect((await screen.findByRole('dialog', { name: '完整的錯誤' })).textContent).toBe(LONG.replaceAll('`', ''));
});

test('with a hidden label the error takes the place of the hint under the field', () => {
  const { container } = render(<TextField label="搜尋" hideLabel hint="輸入名稱" error="找不到" />);
  const error = container.querySelector('.ui-field-error') as HTMLElement;
  const input = screen.getByRole('textbox');
  expect(error.getBoundingClientRect().top).toBeGreaterThanOrEqual(input.getBoundingClientRect().bottom);
  expect(container.querySelector('.ui-field-hint')).toBeNull();
  expect(input.getAttribute('aria-describedby')).toBe(error.id);
});

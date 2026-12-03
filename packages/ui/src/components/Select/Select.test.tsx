import { expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { Select } from '../../index';

test('an empty Select with an error: the warning icon sits at the right end beside the caret, not in the middle', () => {
  const { container } = render(
    <div style={{ width: 360 }}>
      <Select label="地區" options={[{ value: 'tw', label: '臺灣' }]} value="" onChange={() => {}} error="請選擇地區" />
    </div>,
  );
  const trigger = container.querySelector('.ui-select-trigger') as HTMLElement;
  const icon = trigger.querySelector('.ui-field-icon') as Element;
  const chev = trigger.querySelector('.ui-select-chev') as Element;
  const t = trigger.getBoundingClientRect();
  expect(t.right - icon.getBoundingClientRect().right).toBeLessThan(48);
  expect(chev.getBoundingClientRect().left - icon.getBoundingClientRect().right).toBeLessThanOrEqual(12);
});

test('opening adds no inline <style>: a page whose CSP allows only its own style sheets logs no error', async () => {
  const before = document.querySelectorAll('style').length;
  render(
    <Select
      label="顏色"
      options={[
        { value: 'r', label: '紅' },
        { value: 'g', label: '綠' },
      ]}
      value="r"
      onChange={() => {}}
    />,
  );
  await userEvent.setup().click(screen.getByRole('combobox', { name: '顏色' }));
  await screen.findByRole('option', { name: '綠' });
  // Base UI's would be a <style> of its own (with an href for React to hoist it); the class's rule is in Select.css.
  expect(document.querySelector('style[href], style[data-href], style[data-precedence]')).toBeNull();
  expect(document.querySelectorAll('style').length).toBe(before);
});

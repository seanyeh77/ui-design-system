import * as React from 'react';
import { expect, test, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import '@seanyeh77/tokens/tokens.css';
import '../../styles.css';
import { WheelPicker } from '../../index';
import { plans } from './WheelPicker.preview';

function Host({ start = 'm', onChange }: { start?: string; onChange?: (v: string) => void }) {
  const [v, setV] = React.useState(start);
  return (
    <div style={{ width: 220 }}>
      <WheelPicker
        label="機器大小"
        value={v}
        options={plans}
        onChange={(n) => {
          setV(n);
          onChange?.(n);
        }}
      />
    </div>
  );
}
const el = (s: string) => document.querySelector(s) as HTMLElement;
const row = (label: string) => screen.getByText(label, { selector: '.ui-wheel-face > :first-child' }).closest('.ui-wheel-row') as HTMLElement;
const mid = (e: Element) => {
  const r = e.getBoundingClientRect();
  return r.top + r.height / 2;
};
/** The row is at rest in the middle, and the band has its height. */
const inMiddle = (label: string) =>
  waitFor(
    () => {
      expect(Math.abs(mid(row(label)) - mid(el('.ui-wheel-box')))).toBeLessThan(1.5);
      expect(Math.abs(el('.ui-wheel-band').offsetHeight - row(label).offsetHeight)).toBeLessThan(1.5);
    },
    { timeout: 3000 },
  );

test('every row has the height of its own text, and the band takes the height of the row in the middle', async () => {
  const user = userEvent.setup();
  render(<Host />);
  // Rows round the back keep their names for screen readers.
  expect(screen.getAllByRole('option', { name: /\S/ })).toHaveLength(plans.length);
  const [plain, detail, long] = ['小', '標準', 'GPU'].map((l) => row(l).offsetHeight);
  expect(plain).toBeLessThan(detail);
  expect(detail).toBeLessThan(long);
  await inMiddle('標準');
  screen.getByRole('listbox', { name: '機器大小' }).focus();
  await user.keyboard('{ArrowDown}');
  await inMiddle('大');
  await user.keyboard('{ArrowDown}');
  await inMiddle('GPU');
  await user.keyboard('{Home}');
  await inMiddle('最小');
  await user.keyboard('{End}');
  await inMiddle('最大');
});

test('scrolling chooses the row that comes to rest in the middle, once', async () => {
  const onChange = vi.fn();
  render(<Host start="xs" onChange={onChange} />);
  await inMiddle('最小');
  const list = screen.getByRole('listbox');
  list.dispatchEvent(new WheelEvent('wheel', { bubbles: true }));
  // Nearly there: the browser snaps the rest of the way.
  list.scrollTo({ top: mid(row('大')) - mid(row('最小')) - 6, behavior: 'smooth' });
  await waitFor(() => expect(onChange).toHaveBeenCalled(), { timeout: 3000 });
  await inMiddle('大');
  expect(onChange.mock.calls).toEqual([['l']]);
  expect(row('大')).toHaveAttribute('aria-selected', 'true');
  expect(list).toHaveAttribute('aria-activedescendant', row('大').id);
});

test('a click on a row, and letters, turn to it', async () => {
  const user = userEvent.setup();
  render(<Host />);
  await inMiddle('標準');
  await user.click(row('大'));
  await inMiddle('大');
  screen.getByRole('listbox').focus();
  await user.keyboard('gp');
  await inMiddle('GPU');
});

test('a value the page does not take turns the wheel back', async () => {
  const onChange = vi.fn();
  render(<WheelPicker label="機器大小" value="m" options={plans} onChange={onChange} />);
  await inMiddle('標準');
  const list = screen.getByRole('listbox');
  list.dispatchEvent(new WheelEvent('wheel', { bubbles: true }));
  list.scrollTo({ top: 0, behavior: 'smooth' });
  await waitFor(() => expect(onChange).toHaveBeenCalledWith('xs'), { timeout: 3000 });
  await inMiddle('標準');
});

test('disabled: neither keys nor clicks change it', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<WheelPicker label="機器大小" value="m" options={plans} onChange={onChange} disabled />);
  await user.click(row('大'));
  await user.tab();
  expect(screen.getByRole('listbox')).not.toHaveFocus();
  expect(onChange).not.toHaveBeenCalled();
});

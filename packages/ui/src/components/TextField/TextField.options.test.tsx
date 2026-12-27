import * as React from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { Dialog, FormGrid, Select, TextField, type TextFieldProps } from '../../index';

const options = [{ value: '30' }, { value: '60', label: '60 分（1 小時）' }, { value: '120', label: '120 分（2 小時）' }];
afterEach(cleanup);

function Field(p: Partial<TextFieldProps>) {
  const [v, setV] = React.useState('60');
  return (
    <TextField
      label="使用時間上限"
      unit="分"
      inputMode="numeric"
      options={options}
      {...p}
      value={v}
      onChange={(x, e) => {
        setV(x);
        p.onChange?.(x, e);
      }}
    />
  );
}
const field = () => screen.getByRole<HTMLInputElement>('combobox', { name: '使用時間上限' });
const list = () => screen.queryByRole('listbox');
const names = () => screen.getAllByRole('option').map((o) => o.textContent);

test('options: a press shows every value, the current one selected; a choice fills the field with a real change event', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<Field onChange={onChange} />);
  expect(field().inputMode).toBe('numeric');
  expect(field().getAttribute('aria-expanded')).toBe('false');
  await user.click(field());
  expect(names()).toEqual(['30\u00a0分', '60 分（1 小時）', '120 分（2 小時）']);
  expect(screen.getByRole('option', { selected: true }).textContent).toBe('60 分（1 小時）');
  await user.click(screen.getByRole('option', { name: '120 分（2 小時）' }));
  expect(field().value).toBe('120');
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange.mock.calls[0][0]).toBe('120');
  expect(onChange.mock.calls[0][1].target).toBe(field());
  await waitFor(() => expect(list()).toBeNull());
  expect(document.activeElement).toBe(field());
});

test('options: any value can be typed, and typing neither opens the list nor leaves it open', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<Field onChange={onChange} />);
  await user.tab();
  expect(list()).toBeNull();
  await user.clear(field());
  await user.type(field(), '4', { skipClick: true });
  expect(list()).toBeNull();
  await user.click(screen.getByRole('button', { name: '常用值' }));
  expect(names().length).toBe(3);
  expect(screen.queryByRole('option', { selected: true })).toBeNull();
  await user.type(field(), '5', { skipClick: true });
  await waitFor(() => expect(list()).toBeNull());
  expect(field().value).toBe('45');
  expect(field().getAttribute('aria-invalid')).toBeNull();
  expect(onChange.mock.lastCall?.[0]).toBe('45');
});

test('options: arrows and Enter choose without sending the form; Enter on a closed list sends it', async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
  render(
    <form onSubmit={onSubmit}>
      <Field />
      <button type="submit">儲存</button>
    </form>,
  );
  await user.tab();
  await user.keyboard('{ArrowDown}');
  await waitFor(() => expect(list()).toBeTruthy());
  await user.keyboard('{ArrowDown}');
  // The field keeps its name while the rest of the page is hidden from screen readers.
  await waitFor(() => expect(field().getAttribute('aria-activedescendant')).toBeTruthy());
  await user.keyboard('{Home}');
  await user.keyboard('{Escape}');
  await waitFor(() => expect(list()).toBeNull());
  expect(field().value).toBe('60');
  await user.keyboard('{ArrowDown}');
  await waitFor(() => expect(list()).toBeTruthy());
  await user.keyboard('{ArrowDown}');
  await waitFor(() => expect(field().getAttribute('aria-activedescendant')).toBeTruthy());
  const active = document.getElementById(field().getAttribute('aria-activedescendant') as string)?.textContent;
  await user.keyboard('{Enter}');
  await waitFor(() => expect(list()).toBeNull());
  expect(active?.startsWith(field().value)).toBe(true);
  expect(onSubmit).not.toHaveBeenCalled();
  await user.keyboard('{Enter}');
  expect(onSubmit).toHaveBeenCalledTimes(1);
});

test('options in a Dialog: Escape closes the list, then the Dialog, and never clears the field', async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  const onChange = vi.fn();
  render(
    <Dialog open title="編輯環境" onOpenChange={onClose}>
      <Field onChange={onChange} />
    </Dialog>,
  );
  await user.click(field());
  expect(list()).toBeTruthy();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(list()).toBeNull());
  expect(onClose).not.toHaveBeenCalled();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  expect(onChange).not.toHaveBeenCalled();
  expect(field().value).toBe('60');
});

test('options: uncontrolled, named in a form; disabled and readOnly do not open', async () => {
  const user = userEvent.setup();
  const { container, rerender } = render(
    <form>
      <TextField label="使用時間上限" name="limit" unit="分" options={options} defaultValue="30" />
    </form>,
  );
  const sent = () => new FormData(container.querySelector('form') as HTMLFormElement).getAll('limit');
  expect(sent()).toEqual(['30']);
  await user.click(field());
  await user.click(screen.getByRole('option', { name: '60 分（1 小時）' }));
  expect(sent()).toEqual(['60']);
  await waitFor(() => expect(list()).toBeNull());
  for (const off of [{ disabled: true }, { readOnly: true }]) {
    rerender(
      <form>
        <TextField label="使用時間上限" options={options} value="30" {...off} />
      </form>,
    );
    fireEvent.click(field());
    fireEvent.click(screen.getByRole('button', { name: '常用值' }));
    expect(list()).toBeNull();
  }
});

test('options: same height, frame and caret as a Select beside it; the open list moves nothing', async () => {
  const user = userEvent.setup();
  const { container } = render(
    <FormGrid>
      <Field required hint="超過後自動關閉" />
      <Select label="環境" value="a" options={[{ value: 'a', label: '正式' }]} hint="x" />
      <p>下面的內容</p>
    </FormGrid>,
  );
  const rect = (sel: string) => (container.querySelector(sel) as HTMLElement).getBoundingClientRect();
  const box = rect('.ui-field-box');
  const sel = rect('.ui-select-trigger');
  expect([box.height, box.left, box.right]).toEqual([sel.height, sel.left, sel.right]);
  const mid = (r: DOMRect) => Math.round((r.left + r.right) / 2);
  expect(mid(rect('.ui-field-box .ui-select-chev'))).toBe(mid(rect('.ui-select-trigger .ui-select-chev')));
  expect(field().required).toBe(true);
  const below = rect('p').top;
  await user.click(field());
  expect(rect('p').top).toBe(below);
  expect(Math.round((document.querySelector('.ui-select-menu') as HTMLElement).offsetWidth)).toBe(Math.round(box.width));
});

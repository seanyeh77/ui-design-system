import * as React from 'react';
import { expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from 'vitest/browser';
import { ChoiceCard, type ChoiceCardOption } from '../../index';

const options: ChoiceCardOption[] = [
  { value: 'py', title: 'Python', note: '推薦', description: '語法簡單。', meta: ['時間上限 3 倍', '記憶體 256 MB'] },
  { value: 'cpp', title: 'C++', description: '執行最快。' },
  { value: 'go', title: 'Go', description: '標準函式庫完整。', disabled: true, reason: '這一題不支援 Go' },
  { value: 'rs', title: 'Rust', description: '記憶體安全。' },
];

test('a radiogroup: Tab enters at the chosen card, arrows move and pick, passing over a disabled card', async () => {
  const onChange = vi.fn();
  function C() {
    const [v, setV] = React.useState('cpp');
    return (
      <>
        <button type="button">before</button>
        <ChoiceCard
          label="程式語言"
          value={v}
          onChange={(x) => {
            setV(x);
            onChange(x);
          }}
          options={options}
        />
      </>
    );
  }
  render(<C />);
  expect(screen.getByRole('radiogroup', { name: '程式語言' })).toBeTruthy();
  screen.getByText('before').focus();
  await userEvent.keyboard('{Tab}');
  expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'C++' }));
  await userEvent.keyboard('{ArrowRight}');
  expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Rust' }));
  expect(onChange).toHaveBeenLastCalledWith('rs');
  expect(screen.getByRole('radio', { name: 'Rust' }).getAttribute('aria-checked')).toBe('true');
  await userEvent.keyboard('{ArrowRight}');
  expect(onChange).toHaveBeenLastCalledWith('py');
  await userEvent.keyboard('{ArrowLeft}');
  expect(onChange).toHaveBeenLastCalledWith('rs');
  await userEvent.click(screen.getByRole('radio', { name: 'C++' }));
  expect(onChange).toHaveBeenLastCalledWith('cpp');
});

test('the name is the title; note, description, meta and reason describe it', () => {
  render(<ChoiceCard aria-label="語言" defaultValue="py" options={options} />);
  const py = screen.getByRole('radio', { name: 'Python' });
  const desc = (py.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent)
    .join('|');
  expect(desc).toMatch(/^推薦\|語法簡單。\|時間上限 3 倍.*記憶體 256 MB$/);
  const go = screen.getByRole('radio', { name: 'Go' }) as HTMLButtonElement;
  expect(go.disabled).toBe(true);
  expect(go.textContent).toContain('這一題不支援 Go');
  // Digits of the meta line in Geist Mono.
  const num = py.querySelector('.ui-choice-meta .ui-num') as HTMLElement;
  expect(num.textContent).toBe('3');
  expect(getComputedStyle(num).fontFamily).toMatch(/Geist Mono/);
});

test('C3 look: the chosen card has a 1 px accent border plus a 1 px inset shadow and a 22 px check; no radio circle', () => {
  render(<ChoiceCard aria-label="語言" defaultValue="cpp" options={options} />);
  const on = screen.getByRole('radio', { name: 'C++' });
  const off = screen.getByRole('radio', { name: 'Rust' });
  const s = getComputedStyle(on);
  expect(s.borderTopWidth).toBe('1px');
  expect(s.boxShadow).toMatch(/inset/);
  expect(s.borderTopColor).not.toBe(getComputedStyle(off).borderTopColor);
  expect(on.getBoundingClientRect().height).toBe(off.getBoundingClientRect().height);
  const check = on.querySelector('.ui-choice-check') as HTMLElement;
  expect(check.offsetWidth).toBe(22);
  expect(off.querySelector('.ui-choice-check')).toBeNull();
  expect(document.querySelector('.ui-radio-ring')).toBeNull();
});

test('cards are at least 220 px: one column in a narrow container, several in a wide one', () => {
  const { rerender } = render(
    <div style={{ width: 360 }}>
      <ChoiceCard aria-label="語言" options={options} />
    </div>,
  );
  const tops = () => screen.getAllByRole('radio').map((r) => Math.round(r.getBoundingClientRect().top));
  expect(new Set(tops()).size).toBe(4);
  rerender(
    <div style={{ width: 1000 }}>
      <ChoiceCard aria-label="語言" options={options} />
    </div>,
  );
  expect(new Set(tops()).size).toBe(1);
});

test('warns about a disabled card without a reason', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  render(
    <ChoiceCard
      aria-label="語言"
      options={[
        { value: 'a', title: 'A', description: 'a', disabled: true },
        { value: 'b', title: 'B' },
      ]}
    />,
  );
  expect(warn.mock.calls.join('\n')).toMatch(/disabled without a reason/);
  warn.mockRestore();
});

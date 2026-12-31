import * as React from 'react';
import { expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import '@seanyeh77/tokens/tokens.css';
import '../../styles.css';
import { Slider, type SliderProps } from '../../index';

function Host(p: Partial<SliderProps>) {
  const [v, setV] = React.useState(p.value ?? 40);
  return (
    <div style={{ width: 300 }}>
      <Slider
        label="大小"
        {...p}
        value={v}
        onChange={(n) => {
          setV(n);
          p.onChange?.(n);
        }}
      />
    </div>
  );
}
const rect = (s: string) => (document.querySelector(s) as HTMLElement).getBoundingClientRect();
const middle = () => rect('.ui-slider-thumb').left + rect('.ui-slider-thumb').width / 2;
const press = (type: string, x: number, buttons = 1) => {
  const at = {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: rect('.ui-slider-control').top + 16,
    button: 0,
    buttons,
    pointerId: 1,
    pointerType: 'mouse',
  };
  const el = type === 'pointerdown' ? (document.elementFromPoint(at.clientX, at.clientY) ?? document) : document;
  el.dispatchEvent(new PointerEvent(type, at));
};

test.each([0, 1, 37, 50, 99, 100])('the fill ends at the middle of the thumb: %i', (value) => {
  render(<Host value={value} />);
  expect(Math.abs(rect('.ui-slider-fill').right - middle())).toBeLessThan(0.6);
  // At both ends the thumb stays inside the line.
  expect(rect('.ui-slider-thumb').left).toBeGreaterThanOrEqual(rect('.ui-slider-control').left - 0.6);
  expect(rect('.ui-slider-thumb').right).toBeLessThanOrEqual(rect('.ui-slider-control').right + 0.6);
});

test('while it is dragged the fill goes with the thumb, in the same frame', async () => {
  const onChange = vi.fn();
  const onCommit = vi.fn();
  render(<Host value={20} onChange={onChange} onCommit={onCommit} />);
  const box = rect('.ui-slider-control');
  press('pointerdown', middle());
  for (const part of [0.3, 0.55, 0.8]) {
    const x = box.left + box.width * part;
    press('pointermove', x);
    await vi.waitFor(() => expect(Math.abs(middle() - x)).toBeLessThan(3));
    expect(Math.abs(rect('.ui-slider-fill').right - middle())).toBeLessThan(0.6);
  }
  expect(onCommit).not.toHaveBeenCalled();
  press('pointerup', box.left + box.width * 0.8, 0);
  await vi.waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1));
  expect(onCommit.mock.calls[0][0]).toBe(onChange.mock.lastCall?.[0]);
});

test('keys, the name and the spoken value', async () => {
  const user = userEvent.setup();
  render(<Host value={40} step={5} unit="%" hint="縮圖的寬度" />);
  const input = screen.getByRole('slider', { name: '大小' });
  expect(input).toHaveAttribute('aria-valuetext', '40 %');
  await user.tab();
  expect(input).toHaveFocus();
  await user.keyboard('{ArrowRight}');
  expect(input).toHaveAttribute('aria-valuetext', '45 %');
  await user.keyboard('{End}');
  expect(screen.getByText('100 %')).toBeInTheDocument();
  expect(getComputedStyle(document.querySelector('.ui-slider-thumb') as HTMLElement).outlineStyle).toBe('solid');
});

import { expect, test, vi } from 'vitest';
import { render } from '@testing-library/react';
import { StatEquation } from '../../index';

const terms = [
  { label: '收入', value: 85000 },
  { label: '支出', value: 62300, op: '-' as const },
];

test('the result is the sum; one line of formula with U+2212; screen readers hear one sentence', () => {
  const { container } = render(<StatEquation label="結餘" format="money" terms={terms} />);
  const num = container.querySelector('.ui-stateq-num') as HTMLElement;
  expect(num.textContent).toBe('22,700');
  expect(container.querySelector('.ui-stateq-prefix')?.textContent).toBe('NT$');
  expect(container.querySelector('.ui-stateq-formula')?.textContent).toBe('=收入 NT$ 85,000−支出 NT$ 62,300');
  expect((container.querySelector('.ui-visually-hidden') as HTMLElement).textContent).toBe('結餘 22,700 元，等於收入 85,000 元減支出 62,300 元');
  for (const el of container.querySelectorAll('.ui-stateq-label, .ui-stateq-value, .ui-stateq-formula')) expect(el.getAttribute('aria-hidden')).toBe('true');
});

test('the result as big as a KpiCard number, in Geist Mono; NT$ half size in the text font; term values in ink', () => {
  const { container } = render(<StatEquation label="結餘" format="money" terms={terms} />);
  const value = container.querySelector('.ui-stateq-value') as HTMLElement;
  expect(getComputedStyle(value).fontSize).toBe('31px');
  expect(getComputedStyle(value).fontFamily).toMatch(/Geist Mono/);
  const prefix = container.querySelector('.ui-stateq-prefix') as HTMLElement;
  expect(getComputedStyle(prefix).fontSize).toBe('15.5px');
  expect(getComputedStyle(prefix).fontFamily).not.toMatch(/Geist Mono/);
  const term = container.querySelector('.ui-stateq-term-value') as HTMLElement;
  const formula = container.querySelector('.ui-stateq-formula') as HTMLElement;
  expect(getComputedStyle(term).color).not.toBe(getComputedStyle(formula).color);
});

test('a unit after every number; a negative result keeps its sign with the digits', () => {
  const { container } = render(
    <StatEquation
      label="剩餘"
      unit="人"
      terms={[
        { label: '上限', value: 10 },
        { label: '已報名', value: 12, op: '-' },
      ]}
    />,
  );
  expect(container.querySelector('.ui-stateq-num')?.textContent).toBe('−2');
  expect(container.querySelector('.ui-stateq-unit')?.textContent).toBe('人');
  expect((container.querySelector('.ui-visually-hidden') as HTMLElement).textContent).toBe('剩餘 −2 人，等於上限 10 人減已報名 12 人');
});

test('warns when result is not the sum of the terms', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { container } = render(<StatEquation label="結餘" format="money" result={30000} terms={terms} />);
  expect(warn.mock.calls.join('\n')).toMatch(/not the sum of the terms/);
  expect(container.querySelector('.ui-stateq-num')?.textContent).toBe('30,000');
  warn.mockRestore();
});

test('copied text has the hyphen minus', () => {
  const { container } = render(<StatEquation label="結餘" format="money" terms={terms} />);
  const formula = container.querySelector('.ui-stateq-formula') as HTMLElement;
  const range = document.createRange();
  range.selectNodeContents(formula);
  getSelection()?.removeAllRanges();
  getSelection()?.addRange(range);
  const data = new DataTransfer();
  formula.dispatchEvent(new ClipboardEvent('copy', { bubbles: true, cancelable: true, clipboardData: data }));
  expect(data.getData('text/plain')).toContain('-');
  expect(data.getData('text/plain')).not.toContain('−');
});

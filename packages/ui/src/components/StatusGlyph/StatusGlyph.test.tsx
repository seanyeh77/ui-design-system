import { expect, test } from 'vitest';
import { render } from '@testing-library/react';
import { Change, Meter, StatusGlyph } from '../../index';

test('StatusGlyph draws the same icons as the components, hidden from screen readers, sized by the text', () => {
  const { container } = render(
    <div style={{ fontSize: 20 }}>
      <span id="w">
        <StatusGlyph kind="warning" />
        注意
      </span>
      <span id="u">
        <StatusGlyph kind="up" />
      </span>
      <span id="d">
        <StatusGlyph kind="down" />
      </span>
      <span id="k">
        <StatusGlyph kind="done" />
      </span>
      <Change value={1.85} />
      <Meter label="溫度" value={28} min={20} max={30} warn={27} />
    </div>,
  );
  const svg = (id: string) => container.querySelector(`#${id} svg`) as SVGElement;
  expect(svg('w').classList.contains('ui-glyph-warn')).toBe(true);
  expect(svg('w').getAttribute('aria-hidden')).toBe('true');
  // 1 em of the text around it.
  expect(svg('w').getBoundingClientRect().width).toBeCloseTo(20, 0);
  // The same markup as Change's rise and Meter's warning.
  expect(svg('u').outerHTML).toBe((container.querySelector('.ui-change svg') as SVGElement).outerHTML);
  expect(svg('w').outerHTML).toBe((container.querySelector('.ui-meter-state svg') as SVGElement).outerHTML);
  expect(svg('d').innerHTML).not.toBe(svg('u').innerHTML);
  expect(svg('k').classList.contains('ui-glyph-check')).toBe(true);
});

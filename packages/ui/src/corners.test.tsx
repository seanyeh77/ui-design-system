import { afterEach, expect, test } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import '@seanyeh77/tokens/tokens.css';
import './styles.css';
import { Button, Card, DatePicker, Menu, SegmentedControl, Select, Switch, ThemePicker, WheelPicker } from './index';

// Corners (docs/theme.md): a frame inside a frame has the same corner centre, so the inner radius is the outer one less
// the distance between them; token corners are smooth, circles stay round.

const options = [
  { value: 'a', label: '甲' },
  { value: 'b', label: '乙' },
];
afterEach(() => document.documentElement.removeAttribute('data-theme'));

const sharesCentre = (outer: Element | null, inner: Element | null) => {
  if (!outer || !inner) throw new Error('not rendered');
  const [o, i] = [outer.getBoundingClientRect(), inner.getBoundingClientRect()];
  const r = (e: Element) => parseFloat(getComputedStyle(e).borderTopLeftRadius);
  const gap = Math.max(i.left - o.left, i.top - o.top);
  expect(gap).toBeGreaterThan(0);
  expect(Math.abs(r(outer) - gap - r(inner))).toBeLessThan(1.01);
};

test('an inner frame shares the corner centre of the frame around it', async () => {
  const user = userEvent.setup();
  render(
    <>
      <SegmentedControl label="檢視" value="a" onChange={() => {}} options={options} />
      <ThemePicker value="light" onChange={() => {}} />
      <WheelPicker label="大小" value="a" options={options} />
      <Select label="區域" value="a" options={options} />
      <Menu label="更多" items={[{ label: '複製', onSelect: () => {} }]} />
    </>,
  );
  sharesCentre(document.querySelector('.ui-seg'), document.querySelector('.ui-seg-item'));
  sharesCentre(document.querySelector('.ui-themepick-opt'), document.querySelector('.ui-themepick-mini'));
  const band = document.querySelector('.ui-wheel-band');
  const box = document.querySelector('.ui-wheel-box');
  if (!band || !box) throw new Error('not rendered');
  const side = band.getBoundingClientRect().left - box.getBoundingClientRect().left;
  expect(parseFloat(getComputedStyle(box).borderTopLeftRadius) - side).toBeCloseTo(parseFloat(getComputedStyle(band).borderTopLeftRadius), 0);

  await user.click(screen.getByRole('combobox', { name: /區域/ }));
  // A popup is measured until it is placed and has finished growing.
  await waitFor(() => sharesCentre(document.querySelector('.ui-select-menu'), document.querySelector('.ui-select-opt')));
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: '更多' }));
  await waitFor(() => sharesCentre(document.querySelector('.ui-menu'), document.querySelector('.ui-menu-item')));
});

test('token corners bend in smoothly; a switch stays a round pill', () => {
  render(
    <Card title="卡片">
      <Button>儲存</Button>
      <DatePicker label="日期" value={null} onChange={() => {}} />
      <Switch label="通知" />
    </Card>,
  );
  const shape = (s: string) => getComputedStyle(document.querySelector(s) as Element).getPropertyValue('corner-top-left-shape');
  if (!CSS.supports('corner-shape', 'superellipse(1.5)')) return;
  for (const s of ['.ui-card', '.ui-btn', '.ui-datefield']) expect(shape(s), s).toBe('superellipse(1.5)');
  expect(shape('.ui-switch')).toMatch(/^(round|superellipse\(1\))$/);
});

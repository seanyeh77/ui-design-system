import { expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import * as React from 'react';
import { ZoneMap, type Zone } from '../../index';

const ZONES: Zone[] = [
  { id: 'a', name: 'A 區', value: 20.5, unit: '°C', detail: '進氣 21.8 °C' },
  { id: 'b', name: 'B 區', value: 28.4, unit: '°C', tone: 'warning', state: '注意', detail: '進氣 26.1 °C' },
  { id: 'd', name: 'D 區', value: 25.8, unit: '°C', forecast: true },
  { id: 'h', name: 'H 區', value: null },
];

function Map() {
  const [sel, setSel] = React.useState<string | null>(null);
  return <ZoneMap label="機房分區" zones={ZONES} value={sel} onChange={setSel} />;
}

test('zones are buttons named with their figure and state; Tab then Enter or Space selects', async () => {
  const { container } = render(<Map />);
  expect(screen.getAllByRole('button').length).toBe(3);
  const b = screen.getByRole('button', { name: 'B 區，28.4 °C，注意，進氣 26.1 °C' });
  expect(b.querySelector('.ui-zone-state')?.textContent).toBe('注意');
  expect(b.querySelector('.ui-zone-state svg.ui-glyph-warn')).toBeTruthy();
  expect(b.classList.contains('is-warning')).toBe(true);
  expect(screen.getByRole('button', { name: /D 區/ }).classList.contains('ui-forecast')).toBe(true);
  expect(container.querySelector('.ui-zone.is-empty')?.textContent).toContain('沒有資料');
  const user = userEvent.setup();
  await user.tab();
  await user.tab();
  expect(document.activeElement).toBe(b);
  await user.keyboard('{Enter}');
  expect(b.getAttribute('aria-pressed')).toBe('true');
  await user.tab();
  await user.keyboard(' ');
  expect(screen.getByRole('button', { name: /D 區/ }).getAttribute('aria-pressed')).toBe('true');
  expect(b.getAttribute('aria-pressed')).toBe('false');
});

test('fill follows the value on the heat scale, and its text reaches 4.5:1 in both themes', () => {
  render(<ZoneMap label="機房分區" zones={ZONES} />);
  const a = screen.getByRole('button', { name: /A 區/ });
  expect(a.dataset.fill).toBe('heat-1');
  for (const theme of ['light', 'dark']) {
    document.documentElement.setAttribute('data-theme', theme);
    const s = getComputedStyle(a);
    const rgb = (c: string) => (c.match(/\d+/g) ?? []).slice(0, 3).map(Number);
    const lum = (c: number[]) =>
      c
        .map((v) => v / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
        .reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
    const [x, y] = [lum(rgb(s.color)), lum(rgb(s.backgroundColor))];
    expect((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05), theme).toBeGreaterThanOrEqual(4.5);
  }
  document.documentElement.removeAttribute('data-theme');
});

test('fill: rows share the height the map is given, never below rowHeight', async () => {
  const zones = [
    { id: 'a', name: 'A 區', value: 23 },
    { id: 'b', name: 'B 區', value: 24 },
  ];
  const { container } = render(
    <div style={{ display: 'flex', flexDirection: 'column', height: 600, width: 800 }}>
      <ZoneMap label="機房分區" zones={zones} columns={1} fill />
    </div>,
  );
  const zone = container.querySelector('.ui-zone') as HTMLElement;
  await expect.poll(() => zone.getBoundingClientRect().height).toBeGreaterThan(250);
});

test("the heat scale spans the zones' own values by default; the shown figure reads like the name", () => {
  const zones: Zone[] = [
    { id: 'lo', name: '低', value: 40, unit: '%' },
    { id: 'hi', name: '高', value: 80, unit: '%' },
  ];
  const { container } = render(<ZoneMap label="濕度" zones={zones} />);
  const fills = [...container.querySelectorAll('.ui-zone')].map((z) => z.getAttribute('data-fill'));
  expect(fills).toEqual(['heat-1', 'heat-7']);
  const b = screen.getByRole('button', { name: /低/ });
  expect((b.querySelector('.ui-zone-value') as HTMLElement).textContent).toBe('40.0\u00a0%');
  expect(b.getAttribute('aria-label')).toContain('40.0 %');
});

test('signed: a positive difference shows and reads 「+」', () => {
  render(
    <ZoneMap
      label="落差"
      zones={[
        { id: 'a', name: 'A 區', value: 1.1, unit: '°C', signed: true },
        { id: 'b', name: 'B 區', value: -0.2, unit: '°C', signed: true },
      ]}
    />,
  );
  const a = screen.getByRole('button', { name: /A 區/ });
  expect(a.getAttribute('aria-label')).toBe('A 區，+1.1 °C，正常');
  expect((a.querySelector('.ui-zone-value') as HTMLElement).textContent).toBe('+1.1\u00a0°C');
  expect(screen.getByRole('button', { name: /B 區/ }).getAttribute('aria-label')).toBe('B 區，\u22120.2 °C，正常');
});

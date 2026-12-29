import * as React from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { Drawer, SystemDiagram, type SystemDiagramProps, type SystemUnit } from '../../index';
import { boxes, clearOf, loopPipes, unitRow } from './geometry';
import { LOOPS, ROWS, ZONES, manyZones } from './sample';

afterEach(cleanup);

const towers = (n: number): SystemUnit[] => Array.from({ length: n }, (_, i) => ({ id: 'ct' + i, name: `冷卻水塔 ${i + 1}` }));

function Page({ width = 700, height, ...props }: Partial<SystemDiagramProps> & { width?: number; height?: number }) {
  const [sel, setSel] = React.useState<string | null>(null);
  return (
    <div data-testid="box" style={{ width, height, display: 'flex', flexDirection: 'column' }}>
      <SystemDiagram label="空調系統圖" rows={ROWS} loops={LOOPS} zones={ZONES} value={sel} onChange={setSel} {...props} />
      <Drawer open={sel != null} onOpenChange={(o) => !o && setSel(null)} title="細節">
        內容
      </Drawer>
    </div>
  );
}

// Every width from a 320 px phone (264 px inside its card) up, and every number of units a row can show.
test('geometry: dots stay on their own pipe, inside the diagram, and apart from each other and the other pipe', () => {
  for (let width = 264; width <= 1200; width += 7)
    for (const [a, b] of [
      [1, 0],
      [1, 1],
      [2, 1],
      [3, 1],
      [1, 2],
      [2, 2],
      [3, 2],
      [6, 2],
      [4, 0],
      [6, 0],
    ]) {
      const { fit, w } = unitRow(width, [a, b]);
      const upper = boxes(width, Math.min(a, fit), w);
      const lower = b ? boxes(width, Math.min(b, fit), w) : null;
      for (const h of [72, 88, 160]) {
        const { supply, back } = loopPipes(width, h, upper, lower);
        const at = `${width} px, ${a} over ${b}, ${h} px`;
        for (const { dot } of [supply, back]) {
          expect(dot.x, at).toBeGreaterThanOrEqual(8);
          expect(dot.x, at).toBeLessThanOrEqual(width - 8);
          expect(dot.y - 8, at).toBeGreaterThanOrEqual(8);
          expect(dot.y + 8, at).toBeLessThanOrEqual(h - 8);
        }
        expect(Math.hypot(supply.dot.x - back.dot.x, supply.dot.y - back.dot.y), at).toBeGreaterThanOrEqual(20);
      }
      expect(upper[0].x, String(width)).toBeGreaterThanOrEqual(0);
    }
  expect(clearOf(50, 0, 100, [50])).toBe(30);
  expect(clearOf(50, 45, 55, [50])).toBe(50);
});

test('Tab goes from the top down; units, loops and zones are buttons with a name; no data is not', async () => {
  render(<Page />);
  const names = [
    '冷卻水塔 1，開放式',
    '冷卻水塔 2，開放式',
    '冷卻水，冷卻水塔 1、冷卻水塔 2 到 冰水主機',
    '冰水主機，離心式',
    '冰水，冰水主機 到 區域',
    '展覽廳，23.4 °C，正常',
  ];
  for (const name of names) {
    await userEvent.tab();
    expect(document.activeElement?.getAttribute('aria-label')).toBe(name);
  }
  expect(screen.queryByRole('button', { name: /倉庫/ })).toBeNull();
});

test('a loop opens the drawer, and the focus comes back to it', async () => {
  const { container } = render(<Page />);
  expect(container.querySelectorAll('.ui-sd-dot')).toHaveLength(4);
  const loop = screen.getByRole('button', { name: /^冷卻水，/ });
  await userEvent.click(loop);
  await screen.findByRole('dialog');
  expect(loop.getAttribute('aria-pressed')).toBe('true');
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(document.activeElement).toBe(loop));
});

test('selectable false: no button and no dots, its name still read', () => {
  const { container } = render(
    <Page loops={[{ ...LOOPS[0], selectable: false }, LOOPS[1]]} rows={[ROWS[0].map((u) => ({ ...u, selectable: false })), ROWS[1]]} />,
  );
  expect(container.querySelectorAll('.ui-sd-dot')).toHaveLength(2);
  expect(screen.queryByRole('button', { name: /^冷卻水/ })).toBeNull();
  // Its name is for screen readers only: nothing is written on the pipes.
  const read = screen.getByText('冷卻水，冷卻水塔 1、冷卻水塔 2 到 冰水主機').getBoundingClientRect();
  expect(Math.max(read.width, read.height)).toBeLessThanOrEqual(1);
});

test.each([264, 304])('%i px: units that do not fit are in a menu, nothing sticks out, targets are 48 px', async (width) => {
  const onChange = vi.fn();
  const { container } = render(<Page width={width} rows={[towers(6), ROWS[1]]} onChange={onChange} />);
  const root = container.querySelector('.ui-sd') as HTMLElement;
  expect(root.scrollWidth).toBeLessThanOrEqual(width);
  for (const b of root.querySelectorAll('button')) expect(b.getBoundingClientRect().height).toBeGreaterThanOrEqual(48);
  await userEvent.click(screen.getByRole('button', { name: '另 4 台' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: '冷卻水塔 5' }));
  expect(onChange).toHaveBeenCalledWith('ct4', 'unit');
});

test('zones: none is squeezed, and a long list scrolls in its own box, with and without fill', () => {
  const { container, rerender } = render(<Page width={264} />);
  const fits = () => {
    for (const z of container.querySelectorAll<HTMLElement>('.ui-sd-zone')) expect(z.scrollHeight).toBeLessThanOrEqual(z.clientHeight + 1);
  };
  fits();
  const grid = () => container.querySelector('.ui-sd-grid') as HTMLElement;
  rerender(<Page zones={manyZones(80)} />);
  fits();
  expect(grid().scrollHeight).toBeGreaterThan(grid().clientHeight);
  expect((container.querySelector('.ui-sd') as HTMLElement).offsetHeight).toBeLessThan(800);
  rerender(<Page zones={manyZones(80)} fill height={560} />);
  const root = container.querySelector('.ui-sd') as HTMLElement;
  expect(root.offsetHeight).toBe(560);
  expect(root.scrollHeight).toBeLessThanOrEqual(560);
  expect(grid().scrollHeight).toBeGreaterThan(grid().clientHeight);
});

test('fill: few zones, the pipes take the free height', async () => {
  const { container } = render(<Page fill height={760} />);
  await waitFor(() => {
    const loop = container.querySelector('.ui-sd-loop') as HTMLElement;
    expect(loop.offsetHeight).toBeGreaterThan(100);
    expect(loop.querySelector('svg')?.getAttribute('height')).toBe(String(loop.clientHeight));
  });
});

test('warns about a missing loop and an id used twice', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  render(<Page loops={[LOOPS[0]]} zones={[{ id: 'ch1', name: '展覽廳', value: 23 }]} />);
  const said = warn.mock.calls.join('\n');
  warn.mockRestore();
  expect(said).toContain('2 rows and 1 loops');
  expect(said).toContain('"ch1" is used twice');
});

test('fill in a box that is too low: keeps its own least height, so nothing is drawn over the pipes', () => {
  const { container } = render(<Page fill height={230} zones={manyZones(30)} />);
  const parts = [...container.querySelectorAll('.ui-sd-body > *, .ui-sd-legend')].map((e) => e.getBoundingClientRect());
  for (let i = 1; i < parts.length; i++) expect(parts[i].top).toBeGreaterThanOrEqual(parts[i - 1].bottom - 0.5);
  const box = screen.getByTestId('box');
  // The box can scroll to all of it, and the zones still scroll in their own box instead of making it longer.
  expect(box.scrollHeight).toBeGreaterThan(380);
  expect(box.scrollHeight).toBeLessThan(460);
});

test.each([264, 304, 700])('%i px: the outline of a selected unit stays inside the diagram', (width) => {
  const { container } = render(<Page width={width} rows={[towers(3), ROWS[1]]} value="ct0" onChange={() => {}} />);
  const root = (container.querySelector('.ui-sd') as HTMLElement).getBoundingClientRect();
  for (const u of container.querySelectorAll('.ui-sd-unit')) {
    const r = u.getBoundingClientRect();
    expect(r.top - root.top).toBeGreaterThanOrEqual(7);
    expect(r.left - root.left).toBeGreaterThanOrEqual(7);
    expect(root.right - r.right).toBeGreaterThanOrEqual(7);
  }
});

test('a name longer than two lines: the whole name in a tooltip, for a button and for a box that is not one', async () => {
  const long = '地下二樓東側機房備用冷卻水塔 1';
  render(
    <Page
      width={304}
      rows={[
        [
          { id: 'a', name: long },
          { id: 'b', name: long + '0', selectable: false },
          { id: 'c', name: '水塔' },
        ],
        ROWS[1],
      ]}
    />,
  );
  const tip = () => document.querySelector('.ui-tooltip')?.textContent ?? null;
  // Measured after the boxes got their width: the one that is not a button can then be focused.
  await expect.poll(() => screen.getByText(long + '0').parentElement?.tabIndex).toBe(0);
  await userEvent.tab();
  await expect.poll(tip).toBe(long);
  await userEvent.tab();
  await expect.poll(tip).toBe(long + '0');
  await userEvent.tab();
  expect(document.activeElement?.textContent).toBe('水塔');
  await expect.poll(tip).toBeNull();
});

test('the outline of a zone that the focus scrolls into view is not cut', async () => {
  const { container } = render(<Page zones={manyZones(60)} />);
  const grid = container.querySelector('.ui-sd-grid') as HTMLElement;
  const zones = [...grid.querySelectorAll('button')];
  // One row after another, down and back up, as Tab goes: the next row is often partly in view already.
  for (const z of [...zones, ...[...zones].reverse()]) {
    z.focus();
    const [r, g] = [z.getBoundingClientRect(), grid.getBoundingClientRect()];
    expect(r.bottom + 4, z.textContent ?? '').toBeLessThanOrEqual(g.bottom + 0.5);
    expect(r.top - 4, z.textContent ?? '').toBeGreaterThanOrEqual(g.top - 0.5);
  }
});

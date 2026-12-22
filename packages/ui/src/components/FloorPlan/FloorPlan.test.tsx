import { expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { userEvent as pointer } from 'vitest/browser';
import * as React from 'react';
import { FloorPlan, type FloorPlanZone } from '../../index';
import {
  insidePolygon,
  labelOrder,
  placeLabels,
  textWidth,
  type LabelSpot,
  planBox,
  polygonArea,
  polygonPath,
  screenOf,
  zoneOrder,
  type FloorPlanView,
} from './FloorPlan';
import { EDGES, GROUPS, SHELL, ZONES } from './sample';

const sq = (x0: number, y0: number, x1: number, y1: number) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

test('a MultiPolygon becomes one path, y flipped, each ring closed; holes are inner rings drawn even-odd', () => {
  expect(polygonPath([[sq(0, 0, 2, 1)]])).toBe('M0 0L2 0L2 -1L0 -1Z');
  const holed = [[sq(0, 0, 10, 10), sq(4, 4, 6, 6)]];
  expect(polygonPath(holed).match(/M/g)?.length).toBe(2);
  expect(insidePolygon(2, 2, holed)).toBe(true);
  expect(insidePolygon(5, 5, holed)).toBe(false); // in the hole
  expect(polygonArea(holed)).toBe(96);
  const pieces = [[sq(0, 0, 1, 1)], [sq(3, 0, 4, 1)]];
  expect(insidePolygon(3.5, 0.5, pieces)).toBe(true);
  expect(insidePolygon(2, 0.5, pieces)).toBe(false);
  expect(polygonArea(pieces)).toBe(2);
});

test('the viewBox holds every shape with a 4 % margin, in flipped coordinates (north up)', () => {
  const b = planBox([[[sq(0, 0, 50, 20)]], [[sq(10, 10, 20, 30)]]]);
  // x 0…50, y 0…30 → flipped y −30…0; margin 4 % of 50 = 2
  expect(b).toEqual({ x: -2, y: -32, w: 54, h: 34 });
  // North (y = 30) is at the top of the screen, south (y = 0) further down.
  const { at } = screenOf(b, 540, 340);
  expect(at(0, 30)[1]).toBeCloseTo(20);
  expect(at(0, 0)[1]).toBeCloseTo(320);
  expect(at(0, 0)[0]).toBeCloseTo(20);
});

test('Tab order and label order: primary before muted, each from the smallest area up', () => {
  const zones = [
    { id: 'big', outline: [[sq(0, 0, 10, 10)]] },
    { id: 'mutedSmall', emphasis: 'muted' as const, outline: [[sq(0, 0, 1, 1)]] },
    { id: 'small', outline: [[sq(0, 0, 2, 2)]] },
    { id: 'mutedBig', emphasis: 'muted' as const, outline: [[sq(0, 0, 5, 5)]] },
  ];
  expect(zoneOrder(zones).map((z) => z.id)).toEqual(['small', 'big', 'mutedSmall', 'mutedBig']);
});

test('labels: the full label where it fits, a pill where it does not or the zone is slender, none where it would overlap', () => {
  const view = planBox([[[sq(0, 0, 100, 100)]]]);
  const item = (id: string, x0: number, x1: number, slender = false) => ({
    id,
    outline: [[sq(x0, 40, x1, 60)]],
    label: [(x0 + x1) / 2, 50] as [number, number],
    muted: false,
    slender,
    full: [100, 80] as [number, number],
    pill: [90, 24] as [number, number],
    short: [40, 20] as [number, number],
  });
  const spots = placeLabels([item('wide', 0, 40), item('narrow', 45, 50), item('corridor', 60, 100, true), item('crowded', 46, 49)], view, 1000, 1000);
  expect(spots.get('wide')?.kind).toBe('full');
  // 50 px wide: the pill would cover its neighbours, the figure alone fits inside.
  expect(spots.get('narrow')?.kind).toBe('short');
  // A long corridor: the pill fits inside it.
  expect(spots.get('corridor')?.kind).toBe('pill');
  expect(spots.get('corridor')?.leader).toBeUndefined();
  // 30 px wide and its spot taken by 「narrow」: the pill goes beside the zone, with a line back to it.
  expect(spots.get('crowded')?.kind).toBe('pill');
  expect(spots.get('crowded')?.leader).toHaveLength(4);
});

function Plan(props: { zones?: FloorPlanZone[] }) {
  const [sel, setSel] = React.useState<string | null>(null);
  return (
    <div style={{ width: 900 }}>
      <FloorPlan
        label="機房平面圖"
        zones={props.zones ?? ZONES}
        groups={GROUPS}
        shell={SHELL}
        edges={EDGES}
        min={20}
        max={30}
        warn={27}
        limit={30}
        value={sel}
        onChange={setSel}
      />
    </div>
  );
}

test('zones are buttons in Tab order, named with figure and state (muted adds 次要); Enter or Space selects (controlled)', async () => {
  render(<Plan />);
  const zones = screen.getAllByRole('button').filter((b) => b.closest('svg'));
  // H has no data: not a button. Primary by area (D 50 m², F 52.5, G 57.5, C 75, B 88, A 108), then muted (I 11.25, E 44).
  const names = zones.map((z) => (z.getAttribute('aria-label') ?? '').split('，')[0]);
  expect(names).toEqual(['儲電區 D', '機櫃區 F', '機櫃區 G', 'UPS 室', '機櫃區 B', '冷通道 A', '管道間 I', '走道 E']);
  expect(zones[1].getAttribute('aria-label')).toBe('機櫃區 F，29.6 °C，超過上限，進氣 27.9 °C');
  expect(zones[6].getAttribute('aria-label')).toBe('管道間 I，21.9 °C，注意，次要');
  const user = userEvent.setup();
  await user.tab();
  expect(document.activeElement).toBe(zones[0]);
  await user.keyboard('{Enter}');
  expect(zones[0].getAttribute('aria-pressed')).toBe('true');
  await user.tab();
  await user.keyboard(' ');
  expect(zones[1].getAttribute('aria-pressed')).toBe('true');
  expect(zones[0].getAttribute('aria-pressed')).toBe('false');
  await user.click(zones[4]);
  expect(zones[4].getAttribute('aria-pressed')).toBe('true');
});

test('attention, forecast, no data and the legend', () => {
  const { container } = render(<Plan />);
  expect(container.querySelector('.ui-fp-zone.is-danger .ui-fp-tone')).not.toBeNull();
  expect(container.querySelector('.ui-fp-zone[data-id="d"] path[fill^="url("]')).not.toBeNull();
  expect(container.querySelector('.ui-fp-empty')).not.toBeNull();
  expect(container.querySelector('.ui-fp-legend')?.textContent).toContain('注意 27.0 °C');
  expect(container.querySelector('.ui-fp-legend')?.textContent).toContain('上限 30.0 °C');
  expect(container.querySelector('.ui-fp-legend')?.textContent).toContain('淡色：次要區域');
  // Over the limit: the state word with a warning icon before it (an icon, not a character in the text).
  const over = [...container.querySelectorAll('.ui-fp-state')].find((st) => st.textContent === '超過上限');
  expect(over?.firstElementChild?.matches('svg.ui-glyph-warn')).toBe(true);
  // The corridor is slender: a pill.
  expect([...container.querySelectorAll('.ui-fp-pill')].some((p) => p.textContent?.startsWith('走道 E'))).toBe(true);
});

test('+ − zoom and 重設視角 shows the whole plan again', async () => {
  const { container } = render(<Plan />);
  const svg = container.querySelector('svg') as SVGSVGElement;
  const before = svg.getAttribute('viewBox');
  const reset = screen.getByRole('button', { name: '重設視角' });
  expect(reset.hasAttribute('disabled')).toBe(true);
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: '放大' }));
  await expect.poll(() => svg.getAttribute('viewBox')).not.toBe(before);
  await user.click(reset);
  await expect.poll(() => svg.getAttribute('viewBox')).toBe(before);
});

test('label text on every heat step and chart-1 reaches 4.5:1 in light, dark and teaching, muted labels too', () => {
  const zones: FloorPlanZone[] = [1, 2, 3, 4, 5, 6, 7, 8].flatMap((n) => [
    { id: 'p' + n, name: 'P' + n, value: n, fill: n === 8 ? 'chart-1' : undefined, outline: [[sq(n * 30, 0, n * 30 + 28, 40)]], label: [n * 30 + 14, 20] },
    {
      id: 'm' + n,
      name: 'M' + n,
      value: n,
      fill: n === 8 ? 'chart-1' : undefined,
      emphasis: 'muted' as const,
      outline: [[sq(n * 30, 50, n * 30 + 28, 90)]],
      label: [n * 30 + 14, 70],
    },
  ]);
  const { container } = render(
    <div style={{ width: 2700 }}>
      <FloorPlan label="色階" zones={zones} min={1} max={7} />
    </div>,
  );
  const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
  const lum = (c: number[]) =>
    c
      .map((v) => v / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
  for (const theme of ['light', 'dark', 'teaching']) {
    document.documentElement.setAttribute('data-theme', theme);
    for (const z of zones) {
      const fill = container.querySelector(`.ui-fp-zone[data-id="${z.id}"] .ui-fp-fill`) as Element;
      const label = [...container.querySelectorAll('.ui-fp-label')].find((l) => l.textContent?.startsWith(z.name)) as Element;
      expect(label, z.id).toBeTruthy();
      // color-mix() resolves to color(srgb r g b) in 0…1; plain fills to rgb() in 0…255.
      const raw = getComputedStyle(fill).fill;
      const bg = raw.startsWith('color(') ? rgb(raw.replace('srgb', '')).map((v) => v * 255) : rgb(raw);
      const [x, y] = [lum(rgb(getComputedStyle(label).color)), lum(bg)];
      expect((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05), `${theme} ${z.id}`).toBeGreaterThanOrEqual(4.5);
    }
  }
  document.documentElement.removeAttribute('data-theme');
});

test('the selection and focus outlines do not catch the pointer: hovering and clicking another zone still reach it', async () => {
  const { container } = render(<Plan />);
  const user = userEvent.setup();
  const b = container.querySelector('.ui-fp-zone[data-id="b"]') as Element;
  await user.click(b);
  expect(b.getAttribute('aria-pressed')).toBe('true');
  // The middle of zone A's lower arm, hit-tested like a real pointer.
  const fill = container.querySelector('.ui-fp-zone[data-id="a"] .ui-fp-fill') as SVGGraphicsElement;
  fill.scrollIntoView({ block: 'center', inline: 'center' });
  const r = fill.getBoundingClientRect();
  const hit = document.elementFromPoint(r.left + r.width * 0.25, r.top + r.height * 0.75);
  const zone = hit?.closest('.ui-fp-zone');
  expect(zone?.getAttribute('data-id')).toBe('a');
});

test('under CSS zoom (ConsoleLayout on a large screen) labels sit where they do without zoom, inside the plan', async () => {
  const { container } = render(
    <>
      <div style={{ width: 600 }}>
        <FloorPlan label="機房平面圖" zones={ZONES} min={20} max={30} />
      </div>
      <div style={{ width: 600, zoom: 1.5 }}>
        <FloorPlan label="機房平面圖" zones={ZONES} min={20} max={30} />
      </div>
    </>,
  );
  // Each label's centre as a fraction of its plan's box: the same with and without zoom.
  const spots = (i: number) => {
    const root = container.querySelectorAll('.ui-floorplan')[i];
    const box = (root.querySelector('.ui-fp-box') as HTMLElement).getBoundingClientRect();
    return [...root.querySelectorAll('.ui-fp-label, .ui-fp-pill')].map((l) => {
      const r = l.getBoundingClientRect();
      expect(r.right, l.textContent ?? '').toBeLessThanOrEqual(box.right + 1);
      expect(r.bottom, l.textContent ?? '').toBeLessThanOrEqual(box.bottom + 1);
      return [l.textContent, ((r.left + r.right) / 2 - box.left) / box.width, ((r.top + r.bottom) / 2 - box.top) / box.height] as const;
    });
  };
  const plain = spots(0);
  const zoomed = spots(1);
  expect(zoomed.map((s) => s[0])).toEqual(plain.map((s) => s[0]));
  zoomed.forEach((s, k) => {
    expect(s[1], String(s[0])).toBeCloseTo(plain[k][1], 2);
    expect(s[2], String(s[0])).toBeCloseTo(plain[k][2], 2);
  });
});

test('signed figures: 「+」 on positive differences in labels, the tooltip, the name and the legend; no sign on zero', async () => {
  const zones: FloorPlanZone[] = [
    { id: 'p', name: '機櫃區 P', value: 1.1, unit: '°C', signed: true, outline: [[sq(0, 0, 20, 10)]], label: [10, 5] },
    { id: 'n', name: '機櫃區 N', value: -0.2, unit: '°C', signed: true, outline: [[sq(20, 0, 40, 10)]], label: [30, 5] },
    { id: 'z', name: '機櫃區 Z', value: -0.04, unit: '°C', signed: true, outline: [[sq(0, 10, 20, 20)]], label: [10, 15] },
  ];
  const { container } = render(
    <div style={{ width: 900 }}>
      <FloorPlan label="落差" zones={zones} min={-2} max={2} />
    </div>,
  );
  expect(screen.getByRole('button', { name: /機櫃區 P/ }).getAttribute('aria-label')).toBe('機櫃區 P，+1.1 °C，正常');
  expect(screen.getByRole('button', { name: /機櫃區 N/ }).getAttribute('aria-label')).toBe('機櫃區 N，\u22120.2 °C，正常');
  expect(screen.getByRole('button', { name: /機櫃區 Z/ }).getAttribute('aria-label')).toBe('機櫃區 Z，0.0 °C，正常');
  const text = [...container.querySelectorAll('.ui-fp-label, .ui-fp-pill')].map((l) => l.textContent).join(' ');
  expect(text).toContain('+1.1');
  expect(container.querySelector('.ui-fp-legend')?.textContent).toContain('+2.0');
  await userEvent.setup().hover(container.querySelector('.ui-fp-zone[data-id="p"] .ui-fp-fill') as Element);
  await expect.poll(() => container.querySelector('.ui-fp-tip')?.textContent).toContain('+1.1');
});

test('label room: the selected zone first, then labelPriority, then primary and smaller', () => {
  const z = (id: string, size: number, extra: Partial<FloorPlanZone> = {}) => ({ id, outline: [[sq(0, 0, size, size)]], ...extra });
  const zones = [z('big', 10), z('small', 1), z('vip', 20, { labelPriority: 1 }), z('muted', 0.5, { emphasis: 'muted' })];
  expect(labelOrder(zones).map((x) => x.id)).toEqual(['vip', 'small', 'big', 'muted']);
  expect(labelOrder(zones, 'muted').map((x) => x.id)).toEqual(['muted', 'vip', 'small', 'big']);
  // A big zone whose label point sits beside a small zone's: with priority it keeps its label, the small one loses it.
  const view = planBox([[[sq(0, 0, 100, 100)]]]);
  const item = (id: string, x: number, slender = false) => ({
    id,
    outline: [[sq(x - 20, 40, x + 20, 60)]],
    label: [x, 50] as [number, number],
    muted: false,
    slender,
    full: [300, 80] as [number, number],
    pill: [120, 24] as [number, number],
    short: [40, 20] as [number, number],
  });
  const big = item('big', 50);
  const small = { ...item('small', 55, true), outline: [[sq(54, 49, 56, 51)]] };
  // Labels inside their zones come first, whatever the order: the small zone's pill, which cannot sit inside it, is led
  // out beside it after the big zone has its full label, and the two do not overlap.
  for (const order of [
    [big, small],
    [small, big],
  ]) {
    const spots = placeLabels(order, view, 1000, 1000);
    expect(spots.get('big')?.kind).toBe('full');
    const [a, b] = [spots.get('small'), spots.get('big')] as LabelSpot[];
    expect(a.leader).toHaveLength(4);
    expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true);
  }
  // Over the limit, then attention, get room before the rest.
  const alarms = [z('calm', 1), z('hot', 10, { tone: 'danger' }), z('warm', 5, { tone: 'warning' })];
  expect(labelOrder(alarms).map((x) => x.id)).toEqual(['hot', 'warm', 'calm']);
});

test('defaultView starts there; onViewChange gives the settled view, so a remounted plan can start where it was', async () => {
  const seen: FloorPlanView[] = [];
  const plan = (v?: FloorPlanView) => (
    <div style={{ width: 900 }}>
      <FloorPlan label="機房平面圖" zones={ZONES} defaultView={v} onViewChange={(x) => seen.push(x)} />
    </div>
  );
  const { container } = render(plan({ x: 20, y: 12, zoom: 2 }));
  const box = () => (container.querySelector('svg') as SVGSVGElement).getAttribute('viewBox')?.split(' ').map(Number) ?? [];
  const whole = planBox([...ZONES.map((z) => z.outline)]);
  expect(box()[2]).toBeCloseTo(whole.w / 2, 3);
  expect(box()[0] + box()[2] / 2).toBeCloseTo(20, 3);
  expect(-(box()[1] + box()[3] / 2)).toBeCloseTo(12, 3);
  await userEvent.setup().click(screen.getByRole('button', { name: '放大' }));
  await expect.poll(() => seen.length).toBe(1);
  expect(seen[0].zoom).toBeCloseTo(3, 3);
  const again = render(plan(seen[0]));
  const box2 = (again.container.querySelector('svg') as SVGSVGElement).getAttribute('viewBox')?.split(' ').map(Number) ?? [];
  expect(box2).toHaveLength(4);
  // onViewChange comes just before the last frame is drawn: wait until the first plan shows it.
  await expect.poll(() => Math.max(...box().map((v, i) => Math.abs(v - box2[i])))).toBeLessThan(0.0005);
});

test('tooltip lines show in the tooltip and are read after detail', async () => {
  const zones: FloorPlanZone[] = [{ ...ZONES[0], tooltip: ['濕度 48 %', '風量 1,200 CMH'] }];
  const { container } = render(
    <div style={{ width: 900 }}>
      <FloorPlan label="機房平面圖" zones={zones} />
    </div>,
  );
  expect(screen.getByRole('button', { name: /冷通道 A/ }).getAttribute('aria-label')).toBe('冷通道 A，23.1 °C，正常，進氣 21.8 °C，濕度 48 %，風量 1,200 CMH');
  await userEvent.setup().hover(container.querySelector('.ui-fp-fill') as Element);
  await expect.poll(() => container.querySelector('.ui-fp-tip')?.textContent).toContain('風量 1,200 CMH');
});

test('a pill with the warning icon holds its text: the icon is counted at its real width, so nothing runs past the right edge', async () => {
  const slender = (id: string, name: string, x: number, value: number): FloorPlanZone => ({
    id,
    name,
    value,
    unit: '°C',
    tone: 'danger',
    label: [x + 0.4, 10],
    outline: [
      [
        [
          [x, 2],
          [x + 0.8, 2],
          [x + 0.8, 18],
          [x, 18],
          [x, 2],
        ],
      ],
    ],
  });
  render(<Plan zones={[...ZONES, slender('dc2', 'DC2', 30, 26.8), slender('dc3', 'DC3', 33, 28.4)]} />);
  await document.fonts.ready;
  const pills = [...document.querySelectorAll<HTMLElement>('.ui-fp-pill')].filter((p) => p.querySelector('svg.ui-glyph-warn'));
  expect(pills.length).toBeGreaterThan(0);
  expect(pills.filter((p) => p.scrollWidth > p.clientWidth).map((p) => `${p.textContent} ${p.scrollWidth} > ${p.clientWidth} px`)).toEqual([]);
});

test('a zone too narrow for its pill: the figure alone (no unit) inside it, or the pill beside it with a leader line; over the limit on top', async () => {
  const strip = (id: string, name: string, x: number, w: number, value: number, tone?: FloorPlanZone['tone']): FloorPlanZone => ({
    id,
    name,
    value,
    unit: '°C',
    tone,
    label: [x + w / 2, 10],
    outline: [
      [
        [
          [x, 2],
          [x + w, 2],
          [x + w, 18],
          [x, 18],
          [x, 2],
        ],
      ],
    ],
  });
  render(<Plan zones={[...ZONES, strip('dc1a', 'DC1A', 30, 2.6, 26.8), strip('r2', 'R2', 33.5, 0.25, 31.2, 'danger')]} />);
  const pills = [...document.querySelectorAll<HTMLElement>('.ui-fp-pill')];
  const short = pills.find((p) => p.classList.contains('is-short') && p.textContent === '26.8');
  expect(short, pills.map((p) => p.textContent).join(' | ')).toBeTruthy();
  // Inside its zone, unit left out.
  expect(short?.textContent).not.toContain('°C');
  const r2 = pills.find((p) => p.textContent?.includes('31.2')) as HTMLElement;
  expect(r2.classList.contains('is-danger')).toBe(true);
  // Drawn after every other pill.
  expect(pills.indexOf(r2)).toBe(pills.length - 1);
  expect(r2.classList.contains('is-away')).toBe(true);
  {
    // Beside its zone: a line leads back, and hovering the pill outlines the zone.
    expect(document.querySelectorAll('.ui-fp-leaders line').length).toBeGreaterThan(0);
    // A real pointer: synthetic events would race with wherever the test runner's mouse last was.
    await pointer.hover(r2);
    await expect.poll(() => document.querySelector('.ui-fp-tip')?.textContent ?? '').toContain('R2');
  }
});

test('leader lines never cross one another nor run through another label; a priority zone gets a named pill first', () => {
  const view = planBox([[[sq(0, 0, 100, 100)]]]);
  // A room with thin rack rows beside a narrow strip (AEO's layout): many labels must be led out.
  const zone = (id: string, x0: number, y0: number, x1: number, y1: number, priority = false) => ({
    id,
    outline: [[sq(x0, y0, x1, y1)]],
    label: [(x0 + x1) / 2, (y0 + y1) / 2] as [number, number],
    muted: false,
    slender: true,
    full: [100, 80] as [number, number],
    pill: [96, 24] as [number, number],
    short: [44, 20] as [number, number],
    priority,
  });
  const items = [
    zone('dc1a', 38, 20, 43, 80, true),
    ...Array.from({ length: 6 }, (_, i) => zone('rack' + i, 46, 20 + i * 10, 70, 21.5 + i * 10)),
    zone('dc2', 72, 20, 77, 80),
  ];
  const spots = placeLabels(items, view, 1000, 1000);
  const placed = [...spots.values()].filter((s) => s.kind);
  const lines = placed.flatMap((s) => (s.leader ? [s.leader] : []));
  expect(lines.length).toBeGreaterThan(2);
  const seg = (a: number[], b: number[]) => {
    const d = (p: number[], q: number[], r: number[]) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    const [p1, p2, p3, p4] = [a.slice(0, 2), a.slice(2), b.slice(0, 2), b.slice(2)];
    return d(p3, p4, p1) * d(p3, p4, p2) < 0 && d(p1, p2, p3) * d(p1, p2, p4) < 0;
  };
  for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) expect(seg(lines[i], lines[j]), `lines ${i} and ${j}`).toBe(false);
  // No line runs through another placed label, whichever was placed first (its own pill excepted; a line may start
  // under one).
  for (const s of placed)
    if (s.leader)
      for (const o of placed) {
        if (o === s) continue;
        const [x0, y0, x1, y1] = [o.x + 2, o.y + 2, o.x + o.w - 2, o.y + o.h - 2];
        const startInside = s.leader[0] > x0 && s.leader[0] < x1 && s.leader[1] > y0 && s.leader[1] < y1;
        if (startInside) continue;
        for (let k = 1; k < 40; k++) {
          const x = s.leader[0] + ((s.leader[2] - s.leader[0]) * k) / 40;
          const y = s.leader[1] + ((s.leader[3] - s.leader[1]) * k) / 40;
          expect(x > x0 && x < x1 && y > y0 && y < y1).toBe(false);
        }
      }
  // The priority strip has its name (a pill led out); the plain strip of the same width the figure alone.
  expect(spots.get('dc1a')?.kind).toBe('pill');
  expect(spots.get('dc1a')?.leader).toHaveLength(4);
  expect(spots.get('dc2')?.kind).toBe('short');
});

test('a figure in Geist Mono counts its spaces as whole cells, a symbol in the text at 1.1 em: not under-measured', () => {
  // A symbol from a fallback font (U+26A0, in a zone's own text) 1.1 em, then 5 mono cells of 0.6 em (space, 2, 6, ., 8).
  expect(textWidth('\u26a0 26.8', 12, true)).toBe(Math.ceil((1.1 + 5 * 0.6) * 12));
});

test('across many crowded layouts no pill, placed earlier or later, sits on a leader line', () => {
  // A fixed pseudo-random sequence, so a failure can be reproduced.
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const view = planBox([[[sq(0, 0, 100, 100)]]]);
  let lines = 0;
  for (let n = 0; n < 40; n++) {
    const items = Array.from({ length: 14 }, (_, i) => {
      const x = 10 + rnd() * 70;
      const y = 10 + rnd() * 70;
      const w = 0.5 + rnd() * 1.5;
      const h = 4 + rnd() * 20;
      return {
        id: 'z' + i,
        outline: [[sq(x, y, x + w, y + h)]],
        label: [x + w / 2, y + h / 2] as [number, number],
        muted: false,
        slender: true,
        full: [100, 80] as [number, number],
        pill: [80 + Math.round(rnd() * 40), 24] as [number, number],
        short: [44, 20] as [number, number],
        priority: i < 2,
        alert: true,
      };
    });
    const spots = [...placeLabels(items, view, 600, 600).values()].filter((s) => s.kind);
    for (const s of spots)
      if (s.leader) {
        lines++;
        for (const o of spots) {
          if (o === s) continue;
          const [x0, y0, x1, y1] = [o.x + 2, o.y + 2, o.x + o.w - 2, o.y + o.h - 2];
          if (s.leader[0] > x0 && s.leader[0] < x1 && s.leader[1] > y0 && s.leader[1] < y1) continue;
          for (let k = 1; k < 60; k++) {
            const x = s.leader[0] + ((s.leader[2] - s.leader[0]) * k) / 60;
            const y = s.leader[1] + ((s.leader[3] - s.leader[1]) * k) / 60;
            expect(x > x0 && x < x1 && y > y0 && y < y1, `layout ${n}: a line through a pill`).toBe(false);
          }
        }
      }
  }
  expect(lines).toBeGreaterThan(20);
});

test('GN: zone labels outrank group names: a plan with groups keeps every label it has without them, on phone sizes too', async () => {
  const count = (box: HTMLElement) => box.querySelectorAll('.ui-fp-labels > .ui-fp-label, .ui-fp-labels > .ui-fp-pill').length;
  const rect = (el: Element) => el.getBoundingClientRect();
  const overlap = (a: DOMRect, b: DOMRect) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
  for (const [w, h] of [
    [320, 568],
    [360, 640],
    [390, 844],
    [640, 360],
  ]) {
    const plan = (groups: boolean) => (
      <div style={{ width: w, height: h }}>
        <FloorPlan label="機房平面圖" zones={ZONES} groups={groups ? GROUPS : undefined} shell={SHELL} min={20} max={30} warn={27} limit={30} fill />
      </div>
    );
    const a = render(plan(false));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const without = count(a.container);
    a.unmount();
    const b = render(plan(true));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    expect(count(b.container), `${w} x ${h}`).toBeGreaterThanOrEqual(without);
    const names = [...b.container.querySelectorAll('.ui-fp-group-name')].map(rect);
    const labels = [...b.container.querySelectorAll('.ui-fp-labels > .ui-fp-label, .ui-fp-labels > .ui-fp-pill')].map(rect);
    for (const n of names) for (const l of labels) expect(overlap(n, l), `${w} x ${h}: a group name over a label`).toBe(false);
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) expect(overlap(names[i], names[j])).toBe(false);
    b.unmount();
  }
});

test("borders 'strong': every zone outlined in line-strong; the default outline is the page's surface", () => {
  const strokeOf = (borders?: 'strong') => {
    const { container, unmount } = render(
      <div style={{ width: 600 }}>
        <FloorPlan label="平面圖" zones={ZONES} min={20} max={30} borders={borders} />
      </div>,
    );
    const fill = container.querySelector('.ui-fp-fill') as SVGElement;
    const probe = (v: string) => {
      const el = document.createElement('span');
      el.style.color = `var(${v})`;
      container.append(el);
      const c = getComputedStyle(el).color;
      el.remove();
      return c;
    };
    const out = { stroke: getComputedStyle(fill).stroke, strong: probe('--line-strong'), surface: probe('--surface') };
    unmount();
    return out;
  };
  const strong = strokeOf('strong');
  expect(strong.stroke).toBe(strong.strong);
  const plain = strokeOf();
  expect(plain.stroke).toBe(plain.surface);
});

test('selectEmpty: a zone without a value is a button named by its name alone; hover, click and Enter pick it', async () => {
  const empty = ZONES.find((z) => z.value == null) as FloorPlanZone;
  const onChange = vi.fn();
  const { rerender } = render(
    <div style={{ width: 600 }}>
      <FloorPlan label="平面圖" zones={ZONES} min={20} max={30} onChange={onChange} />
    </div>,
  );
  // Default: not a button.
  expect(screen.queryByRole('button', { name: empty.name })).toBeNull();
  rerender(
    <div style={{ width: 600 }}>
      <FloorPlan label="平面圖" zones={ZONES} min={20} max={30} onChange={onChange} selectEmpty value={null} />
    </div>,
  );
  const zone = screen.getByRole('button', { name: empty.name });
  await userEvent.setup().click(zone);
  expect(onChange).toHaveBeenLastCalledWith(empty.id, empty);
  zone.focus();
  await userEvent.setup().keyboard('{Enter}');
  expect(onChange).toHaveBeenCalledTimes(2);
  // Its label is the name only: no figure, no 「沒有資料」, no state colour.
  const labels = [...document.querySelectorAll('.ui-fp-labels > *')].filter((l) => l.textContent?.includes(empty.name));
  for (const l of labels) expect(l.textContent).not.toContain('沒有資料');
  expect(zone.querySelector('.ui-fp-fill')).toBeNull();
  expect(zone.querySelector('.ui-fp-tone')).toBeNull();
  // Selected: the selection outline is drawn for it too.
  rerender(
    <div style={{ width: 600 }}>
      <FloorPlan label="平面圖" zones={ZONES} min={20} max={30} onChange={onChange} selectEmpty value={empty.id} />
    </div>,
  );
  expect(document.querySelector('[mask*="-sel"]')).toBeTruthy();
});

test('selectEmpty with borders "strong": a room to pick has a solid outline; without selectEmpty it stays dashed', () => {
  const dash = (selectEmpty: boolean) => {
    const { container, unmount } = render(
      <div style={{ width: 600 }}>
        <FloorPlan label="平面圖" zones={ZONES} min={20} max={30} borders="strong" selectEmpty={selectEmpty} />
      </div>,
    );
    const v = getComputedStyle(container.querySelector('.ui-fp-empty') as SVGElement).strokeDasharray;
    unmount();
    return v;
  };
  expect(dash(true)).toBe('none');
  expect(dash(false)).not.toBe('none');
});

test('selectEmpty: an empty zone with a warning tone shows the warning outline, icon and state, read in its name; no figure', async () => {
  const empty = ZONES.find((z) => z.value == null) as FloorPlanZone;
  const zones = ZONES.map((z) => (z.id === empty.id ? { ...z, tone: 'warning' as const, state: '門檻有誤' } : z));
  render(
    <div style={{ width: 600 }}>
      <FloorPlan label="平面圖" zones={zones} min={20} max={30} selectEmpty value={null} onChange={() => {}} />
    </div>,
  );
  const zone = screen.getByRole('button', { name: `${empty.name}，門檻有誤` });
  expect(zone.getAttribute('class')).toContain('is-warning');
  expect(zone.querySelector('.ui-fp-tone')).toBeTruthy();
  const label = [...document.querySelectorAll('.ui-fp-labels > *')].find((l) => l.textContent?.includes(empty.name)) as HTMLElement;
  expect(label.textContent).toContain('門檻有誤');
  expect(label.textContent).not.toContain('沒有資料');
  expect(label.querySelector('svg')).toBeTruthy();
  // Without a tone it stays as before: the name alone.
  const plain = ZONES.filter((z) => z.value == null && z.id !== empty.id);
  for (const z of plain) expect(screen.getByRole('button', { name: z.name })).toBeTruthy();
});

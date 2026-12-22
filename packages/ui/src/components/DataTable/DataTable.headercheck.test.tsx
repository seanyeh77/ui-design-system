// AEO's layer list (multi-floor IDF upload): headings all on the left, a checkbox column with a three-state check in
// its heading, a name field filling its column. SeanYeh's rules (2026-12-16): headings on the left (numbers too), one
// line; a column of only checkboxes has them in its middle; fields fill the cell; headerCheck: the name on the left and
// the check at the right end, the rows' checkboxes under it on the same line; phone cards get one labelled check per
// column above the list.
import { expect, test, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { page } from 'vitest/browser';
import { Card, Checkbox, DataTable, Select, TextField } from '../../index';
import type { DataTableColumn } from '../../index';

type Level = { id: string; level: number; on: boolean; also: boolean; name: string; zones: number };
const LEVELS: Level[] = Array.from({ length: 5 }, (_, i) => ({
  id: 'L' + i,
  level: i * 3.6,
  on: i !== 2,
  also: i === 0,
  name: i ? `${i}F` : '',
  zones: 10 + i * 7,
}));

function Table({ width = 1040, onOn = () => {}, onAlso = () => {} }: { width?: number; onOn?: (v: boolean) => void; onAlso?: (v: boolean) => void }) {
  const columns: DataTableColumn<Level>[] = [
    { key: 'level', label: '高度', numeric: true, unit: 'm', decimals: 1, width: 120 },
    {
      key: 'on',
      label: '建立',
      sortable: false,
      headerCheck: { checked: 'mixed', onChange: onOn, label: '全部建立（已勾 4／5）' },
      render: (r) => <Checkbox checked={r.on} aria-label={`建立 ${r.level} m`} />,
    },
    { key: 'name', label: '名稱', render: (r) => <TextField label="名稱" hideLabel defaultValue={r.name} /> },
    { key: 'zones', label: '區域數', numeric: true, width: 140 },
    {
      key: 'kind',
      label: '用途',
      width: 300,
      grow: 0,
      render: () => <Select label="用途" hideLabel value="office" options={[{ value: 'office', label: '辦公' }]} />,
    },
    { key: 'code', label: '代碼', width: 300, grow: 0, render: (r) => <TextField label="代碼" hideLabel defaultValue={r.id} /> },
    {
      key: 'also',
      label: '複製',
      sortable: false,
      headerCheck: { checked: false, onChange: onAlso, label: '全部複製' },
      render: (r) => <Checkbox checked={r.also} aria-label={`複製 ${r.level} m`} />,
    },
    { key: 'note', label: '備註勾選', sortable: false, render: (r) => <Checkbox checked={r.on} aria-label={`備註 ${r.level} m`} /> },
  ];
  return (
    <div style={{ width }}>
      <DataTable label="層清單" urlSync={false} toolbar={false} rows={LEVELS} columns={columns} />
    </div>
  );
}

const box = (el: Element | null) => (el as Element).getBoundingClientRect();
const settle = () => new Promise((r) => setTimeout(r, 250));
const head = (c: HTMLElement, key: string) => c.querySelector(`.ui-dt-head [data-col="${key}"]`) as HTMLElement;
const cells = (c: HTMLElement, key: string) => [...c.querySelectorAll<HTMLElement>(`.ui-dt-body [data-col="${key}"]`)];
const padL = (el: HTMLElement) => parseFloat(getComputedStyle(el).paddingLeft);
const padR = (el: HTMLElement) => parseFloat(getComputedStyle(el).paddingRight);

test('every heading starts at its cell padding on the left, numbers too, on one line; the numbers stay on the right', async () => {
  await page.viewport(1280, 800);
  const { container } = render(<Table />);
  await settle();
  for (const key of ['level', 'on', 'name', 'zones']) {
    const th = head(container, key);
    // The heading's text (a bare text node when it does not sort, else its sort button) starts at the left padding.
    const r = document.createRange();
    r.selectNodeContents(th.firstChild as Node);
    const left = r.getBoundingClientRect().left;
    expect(Math.abs(left - (box(th).left + padL(th))), key).toBeLessThanOrEqual(1);
    // One line: no taller than the 44 px heading row.
    expect(box(th).height, key).toBeLessThanOrEqual(45);
  }
  const num = cells(container, 'zones')[0];
  const r = document.createRange();
  r.selectNodeContents(num);
  expect(Math.abs(r.getBoundingClientRect().right - (box(num).right - padR(num)))).toBeLessThanOrEqual(1.5);
});

test('headerCheck: a three-state check in the heading, named by label, that does not sort; at the right end with the rows under it', async () => {
  await page.viewport(1280, 800);
  const onOn = vi.fn();
  const { container } = render(<Table onOn={onOn} />);
  await settle();
  const th = head(container, 'on');
  const check = th.querySelector('[role="checkbox"]') as HTMLElement;
  expect(check).toBeTruthy();
  expect(check.getAttribute('aria-label')).toBe('全部建立（已勾 4／5）');
  expect(check.getAttribute('aria-checked')).toBe('mixed');
  // The name on the left, the check at the right end: never over each other.
  const r = document.createRange();
  r.selectNodeContents(th.firstChild as Node);
  const name = r.getBoundingClientRect();
  const cb = box(check);
  expect(cb.left - name.right).toBeGreaterThanOrEqual(8);
  expect(Math.abs(cb.right - (box(th).right - padR(th)))).toBeLessThanOrEqual(1);
  // Every row's checkbox in that column sits on the same vertical line as the heading's.
  for (const cell of cells(container, 'on')) {
    const rb = box(cell.querySelector('.ui-check-box'));
    expect(Math.abs((rb.left + rb.right) / 2 - (cb.left + cb.right) / 2)).toBeLessThanOrEqual(1);
  }
  // A click calls onChange with the next state (from mixed: true) and leaves the sort alone.
  fireEvent.click(check);
  expect(onOn).toHaveBeenCalledWith(true);
  expect(container.querySelector('.ui-dt-head [aria-sort="ascending"], .ui-dt-head [aria-sort="descending"]')).toBeNull();
});

test('two headerCheck columns work on their own', async () => {
  await page.viewport(1280, 800);
  const onOn = vi.fn();
  const onAlso = vi.fn();
  const { container } = render(<Table onOn={onOn} onAlso={onAlso} />);
  await settle();
  fireEvent.click(head(container, 'also').querySelector('[role="checkbox"]') as HTMLElement);
  expect(onAlso).toHaveBeenCalledWith(true);
  expect(onOn).not.toHaveBeenCalled();
});

test('a column of only checkboxes (no headerCheck) has them in the middle of the cell, not at its left edge', async () => {
  await page.viewport(1280, 800);
  const { container } = render(<Table />);
  await settle();
  for (const cell of cells(container, 'note')) {
    const c = box(cell);
    const b = box(cell.querySelector('.ui-check-box'));
    expect(Math.abs((b.left + b.right) / 2 - (c.left + c.right) / 2)).toBeLessThanOrEqual(1.5);
    expect(Math.abs((b.top + b.bottom) / 2 - (c.top + c.bottom) / 2)).toBeLessThanOrEqual(1.5);
  }
});

test('a text field or a select in a row fills its cell, leaving only the cell padding', async () => {
  await page.viewport(1600, 800);
  const { container } = render(<Table width={1500} />);
  await settle();
  for (const cell of [...cells(container, 'name'), ...cells(container, 'kind'), ...cells(container, 'code')]) {
    const input = cell.querySelector('input, .ui-select-trigger') as HTMLElement;
    const c = box(cell);
    const i = box(input);
    expect(Math.abs(i.left - (c.left + padL(cell)))).toBeLessThanOrEqual(1);
    expect(Math.abs(i.right - (c.right - padR(cell) - parseFloat(getComputedStyle(cell).borderRightWidth)))).toBeLessThanOrEqual(1);
  }
});

test('phone cards: one labelled check per headerCheck column above the list', async () => {
  await page.viewport(390, 800);
  const onOn = vi.fn();
  const onAlso = vi.fn();
  const { container } = render(<Table width={390} onOn={onOn} onAlso={onAlso} />);
  await settle();
  const dt = container.querySelector('.ui-dt') as HTMLElement;
  expect(dt.classList.contains('is-cards')).toBe(true);
  const bar = dt.querySelector('.ui-dt-headchecks') as HTMLElement;
  expect(bar).toBeTruthy();
  const checks = [...bar.querySelectorAll<HTMLElement>('[role="checkbox"]')];
  expect(checks.map((c) => c.textContent)).toEqual(['全部建立（已勾 4／5）', '全部複製']);
  expect(checks.map((c) => c.getAttribute('aria-checked'))).toEqual(['mixed', 'false']);
  // Above the rows.
  expect(box(bar).bottom).toBeLessThanOrEqual(box(dt.querySelector('.ui-dt-body')).top + 1);
  fireEvent.click(checks[1]);
  expect(onAlso).toHaveBeenCalledWith(true);
  expect(onOn).not.toHaveBeenCalled();
});

test('headerCheck: dragging or arrow keys stop where the name, 12 px and the check still fit; aria-valuemin says so', async () => {
  await page.viewport(1280, 800);
  const { container } = render(<Table />);
  await settle();
  const th = head(container, 'on');
  const sep = th.querySelector('[role="separator"]') as HTMLElement;
  const name = (th.firstElementChild ?? th) as HTMLElement;
  const least = () => {
    const r = document.createRange();
    r.selectNodeContents(name);
    return r.getBoundingClientRect().width + 12 + box(th.querySelector('[role="checkbox"]')).width + padL(th) + padR(th);
  };
  const want = least();
  expect(Number(sep.getAttribute('aria-valuemin'))).toBeGreaterThanOrEqual(Math.floor(want));
  for (let i = 0; i < 12; i++) fireEvent.keyDown(sep, { key: 'ArrowLeft' });
  await settle();
  const r = document.createRange();
  r.selectNodeContents(name);
  const n = r.getBoundingClientRect();
  const cb = box(th.querySelector('[role="checkbox"]'));
  // Stopped at the least width: the name whole and 12 px clear of the check, the rows' checkboxes still under it.
  expect(Math.abs(box(th).width - Number(sep.getAttribute('aria-valuemin')))).toBeLessThanOrEqual(1);
  expect(cb.left - n.right).toBeGreaterThanOrEqual(11.5);
  expect(name.scrollWidth).toBeLessThanOrEqual(name.clientWidth + 1);
  const rb = box(cells(container, 'on')[0].querySelector('.ui-check-box'));
  expect(Math.abs(rb.left - cb.left)).toBeLessThanOrEqual(1);
});

test('headerCheck: a drag past the least width stays there step by step, and a drag at it is not taken as a click', async () => {
  await page.viewport(1280, 800);
  const { container } = render(<Table />);
  await settle();
  const th = head(container, 'on');
  const sep = () => th.querySelector('[role="separator"]') as HTMLElement;
  const w = () => Math.round(box(th).width);
  const drag = async (dx: number) => {
    const s = box(sep());
    let x = s.left + s.width / 2;
    const y = s.top + s.height / 2;
    const seen: number[] = [];
    fireEvent.pointerDown(sep(), { button: 0, clientX: x, clientY: y, pointerId: 1 });
    for (let d = 6; d <= Math.abs(dx); d += 6) {
      x += Math.sign(dx) * 6;
      fireEvent.pointerMove(sep(), { clientX: x, clientY: y, pointerId: 1 });
      await new Promise((r) => requestAnimationFrame(r));
      seen.push(w());
    }
    fireEvent.pointerUp(sep(), { clientX: x, clientY: y, pointerId: 1 });
    await settle();
    return seen;
  };
  const least = Number(sep().getAttribute('aria-valuemin'));
  await drag(60);
  expect(w()).toBeGreaterThan(least + 40);
  // Narrower, then on past the least width: never below it, never back and forth.
  const steps = await drag(-120);
  steps.forEach((v, i) => {
    expect(v).toBeGreaterThanOrEqual(least - 1);
    if (i) expect(v).toBeLessThanOrEqual(steps[i - 1]);
  });
  expect(Math.abs(w() - least)).toBeLessThanOrEqual(1);
  // Pressed at the least width, moved 30 px narrower and let go: a drag, not a click that widens the column.
  const again = await drag(-30);
  expect(again.every((v) => Math.abs(v - least) <= 1)).toBe(true);
  expect(Math.abs(w() - least)).toBeLessThanOrEqual(1);
});

test('cards by the width of the table itself on a wide screen (a tablet, a side panel): the line of checks shows with them', async () => {
  await page.viewport(1024, 800);
  const onOn = vi.fn();
  const { container } = render(<Table width={480} onOn={onOn} />);
  await settle();
  const dt = container.querySelector('.ui-dt') as HTMLElement;
  expect(dt.classList.contains('is-cards')).toBe(true);
  expect(getComputedStyle(dt.querySelector('.ui-dt-head') as Element).display).toBe('none');
  const check = dt.querySelector('.ui-dt-headchecks [role="checkbox"]') as HTMLElement;
  expect(box(check).width).toBeGreaterThan(0);
  fireEvent.click(check);
  expect(onOn).toHaveBeenCalledWith(true);
});

test('cards: the checkbox of a headerCheck column at the right edge of the card, under the line above; the field name of a control centred beside it', async () => {
  await page.viewport(390, 800);
  const { container } = render(<Table width={390} />);
  await settle();
  const dt = container.querySelector('.ui-dt') as HTMLElement;
  expect(dt.classList.contains('is-cards')).toBe(true);
  const card = dt.querySelector('.ui-dt-body .ui-dt-row') as HTMLElement;
  const input = box(card.querySelector('[data-col="code"] input'));
  const cell = card.querySelector('[data-col="on"]') as HTMLElement;
  const cb = box(cell.querySelector('.ui-check-box'));
  // Right edges: the card's checkbox and its inputs.
  expect(Math.abs(cb.right - input.right)).toBeLessThanOrEqual(1);
  // The line above: name on the left, box on the right, over the cards' boxes; at least 44 px to tap.
  const line = dt.querySelector('.ui-dt-headchecks [role="checkbox"]') as HTMLElement;
  expect(box(line).height).toBeGreaterThanOrEqual(44);
  expect(Math.abs(box(line.querySelector('.ui-check-box')).right - cb.right)).toBeLessThanOrEqual(1);
  // The field name 「建立」 in the middle of the checkbox's height, not at its top.
  const before = getComputedStyle(cell, '::before');
  const mid = cell.getBoundingClientRect().top + parseFloat(before.top) + parseFloat(before.marginTop) + parseFloat(before.height) / 2;
  expect(Math.abs(mid - (cb.top + cb.bottom) / 2)).toBeLessThanOrEqual(2);
});

test.each([390, 340, 300])('cards %i px wide: a field or a select stays in the card and ends where the checkboxes do', async (width) => {
  await page.viewport(390, 800);
  const { container } = render(
    <Card>
      <Table width={width - 64} />
    </Card>,
  );
  await settle();
  const card = container.querySelector('.ui-dt.is-cards .ui-dt-body .ui-dt-row') as HTMLElement;
  const edge = box(card.querySelector('[data-col="on"] .ui-check-box')).right;
  expect(edge).toBeLessThan(box(card).right);
  for (const control of ['[data-col="name"] input', '[data-col="code"] input', '[data-col="kind"] .ui-select-trigger']) {
    expect(Math.abs(box(card.querySelector(control)).right - edge), control).toBeLessThanOrEqual(1);
  }
});

test('cards: the field name sits in the middle of a value on two lines, and is still cut with …', async () => {
  await page.viewport(390, 800);
  const { container } = render(
    <div style={{ width: 340 }}>
      <DataTable
        label="感測器"
        urlSync={false}
        toolbar={false}
        rows={[{ id: '1', name: 'CO2-201', zone: '2F 會議室，靠近空調出風口與逃生門之間的牆面，離地 150 公分' }]}
        columns={[
          { key: 'name', label: '名稱', mobile: 'title' },
          { key: 'zone', label: '區域' },
        ]}
      />
    </div>,
  );
  await settle();
  const cell = container.querySelector('.ui-dt.is-cards [data-col="zone"][data-label]') as HTMLElement;
  const before = getComputedStyle(cell, '::before');
  const h = box(cell).height;
  expect(h).toBeGreaterThan(parseFloat(before.height) * 1.8);
  expect(Math.abs(parseFloat(before.top) + parseFloat(before.marginTop) + parseFloat(before.height) / 2 - h / 2)).toBeLessThanOrEqual(1);
  expect(before.textOverflow).toBe('ellipsis');
  expect(before.display).toBe('block');
});

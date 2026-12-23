// hpc-arena's leaderboard (SeanYeh: 「C2 M2 S1 U3」): standing cells whose parts line up from row to row, the reader's
// own row, a place column, live rows that keep their order until 「重新排序」, best-first sorting and a controlled sort.
import { expect, test, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { page, userEvent } from 'vitest/browser';
import { DataTable, type DataTableColumn } from '../../index';

type Team = { id: string; team: string; score: number; ms: number; subs: number };
const ROWS: Team[] = [
  { id: 'a', team: '向量化小隊', score: 980, ms: 930, subs: 10 },
  { id: 'b', team: 'Cache 獵人', score: 920, ms: 1041, subs: 27 },
  { id: 'c', team: '第 7 組', score: 640, ms: 1287, subs: 4 },
  { id: 'd', team: '平行宇宙', score: 920, ms: 815, subs: 18 },
];
const COLS: DataTableColumn<Team>[] = [
  { key: 'team', label: '隊伍' },
  { key: 'score', label: '總分', unit: '分', better: 'higher', standing: true },
  { key: 'ms', label: '執行時間', unit: 'ms', better: 'lower', standing: true },
  { key: 'subs', label: '提交次數', numeric: true, unit: '次' },
];
const names = (c: HTMLElement) =>
  [...c.querySelectorAll('.ui-dt-body .ui-dt-row')].map((r) =>
    r.querySelector('[data-col="team"] .ui-dt-rowlink, [data-col="team"]')?.textContent?.replace('你', '').trim(),
  );
const box = (el: Element) => el.getBoundingClientRect();

test('standing: bar, number, unit and place each line up from row to row; equal values share a place; screen readers hear 「第 n 名」', async () => {
  await page.viewport(1280, 800);
  const { container } = render(<DataTable label="排行榜" urlSync={false} rows={ROWS} columns={COLS} />);
  const cells = [...container.querySelectorAll<HTMLElement>('.ui-dt-body [data-col="score"] .ui-dt-standing')];
  expect(cells).toHaveLength(4);
  for (const part of ['.ui-dt-bar', '.ui-dt-standing-n', '.ui-unit', '.ui-dt-rank']) {
    const lefts = cells.map((c) => Math.round(box(c.querySelector(part) as Element).left));
    const rights = cells.map((c) => Math.round(box(c.querySelector(part) as Element).right));
    expect(new Set(lefts).size, part + ' left').toBe(1);
    expect(new Set(rights).size, part + ' right').toBe(1);
  }
  // The number and the unit share a baseline: their bottoms match within a pixel.
  const n = box(cells[0].querySelector('.ui-dt-standing-n') as Element);
  const u = box(cells[0].querySelector('.ui-unit') as Element);
  expect(Math.abs(n.bottom - u.bottom)).toBeLessThanOrEqual(1);
  // 980 first, the two 920s second, 640 fourth (1, 2, 2, 4).
  expect(cells.map((c) => c.querySelector('.ui-dt-rank [aria-hidden]')?.textContent)).toEqual(['#1', '#2', '#4', '#2']);
  expect(cells[0].querySelector('.ui-dt-rank')?.classList.contains('is-top')).toBe(true);
  expect(cells[0].textContent).toContain('，第 1 名');
  // A lower time is better: 815 ms is first and has the full bar.
  const ms = [...container.querySelectorAll<HTMLElement>('.ui-dt-body [data-col="ms"] .ui-dt-bar > span')].map((b) => b.style.width);
  expect(ms[3]).toBe('100%');
  expect(parseFloat(ms[2])).toBeLessThan(70);
});

test('better: the first click puts the best first, lower values first for a time; the 「排序」 panel starts the same way', async () => {
  await page.viewport(1280, 800);
  const { container } = render(<DataTable label="排行榜" urlSync={false} rows={ROWS} columns={COLS} />);
  await userEvent.click(screen.getByRole('button', { name: '執行時間' }));
  expect(names(container)).toEqual(['平行宇宙', '向量化小隊', 'Cache 獵人', '第 7 組']);
  await userEvent.click(screen.getByRole('button', { name: '總分' }));
  expect(names(container)[0]).toBe('向量化小隊');
  expect(names(container)[3]).toBe('第 7 組');
});

test('sort and onSortChange: the page holds the sort; a heading asks for a new one', async () => {
  await page.viewport(1280, 800);
  const onSortChange = vi.fn();
  const { container, rerender } = render(
    <DataTable label="排行榜" urlSync={false} rows={ROWS} columns={COLS} sort={[{ key: 'ms', dir: 'asc' }]} onSortChange={onSortChange} />,
  );
  expect(names(container)[0]).toBe('平行宇宙');
  await userEvent.click(screen.getByRole('button', { name: '總分' }));
  expect(onSortChange).toHaveBeenLastCalledWith([{ key: 'score', dir: 'desc' }]);
  // Not changed until the page passes it back.
  expect(names(container)[0]).toBe('平行宇宙');
  rerender(<DataTable label="排行榜" urlSync={false} rows={ROWS} columns={COLS} sort={[{ key: 'score', dir: 'desc' }]} onSortChange={onSortChange} />);
  expect(names(container)[0]).toBe('向量化小隊');
});

test('holdOrder: new values change in place and flash; 「重新排序」 gets a dot and the place column says how far each row moves; clicking it sorts', async () => {
  await page.viewport(1280, 800);
  const props = { label: '排行榜', urlSync: false, columns: COLS, place: true, holdOrder: true, defaultSort: [{ key: 'score' as const }] };
  const { container, rerender } = render(<DataTable {...props} rows={ROWS} />);
  expect(names(container)).toEqual(['向量化小隊', 'Cache 獵人', '平行宇宙', '第 7 組']);
  const resort = screen.getByRole('button', { name: '重新排序' });
  expect((resort as HTMLButtonElement).disabled).toBe(true);
  expect(container.querySelector('.ui-dt-head .ui-dt-place')?.textContent).toBe('名次');
  // 第 7 組 scores 990: it stays fourth for now.
  const next = ROWS.map((r) => (r.id === 'c' ? { ...r, score: 990 } : r));
  rerender(<DataTable {...props} rows={next} />);
  expect(names(container)).toEqual(['向量化小隊', 'Cache 獵人', '平行宇宙', '第 7 組']);
  const cell = container.querySelector('[data-rid="c"] > [data-col="score"]');
  expect(cell?.classList.contains('is-changed')).toBe(true);
  expect(container.querySelector('[data-rid="a"] > [data-col="score"]')?.classList.contains('is-changed')).toBe(false);
  expect((resort as HTMLButtonElement).disabled).toBe(false);
  expect(resort.querySelector('.ui-dt-dot')).not.toBeNull();
  const place = (id: string) => container.querySelector(`[data-rid="${id}"] > .ui-dt-place`) as HTMLElement;
  // 「4」, then 「↑3」 (an arrow icon and the number), said as 「重新排序後上升 3 名」.
  expect(place('c').textContent).toBe('43，重新排序後上升 3 名');
  expect(place('c').querySelector('.ui-dt-move.is-up')).not.toBeNull();
  expect(place('a').querySelector('.ui-dt-move.is-down')).not.toBeNull();
  expect(place('a').textContent).toContain('重新排序後下降 1 名');
  await userEvent.click(resort);
  expect(names(container)).toEqual(['第 7 組', '向量化小隊', 'Cache 獵人', '平行宇宙']);
  expect(container.querySelector('.ui-dt-move')).toBeNull();
  expect((resort as HTMLButtonElement).disabled).toBe(true);
});

test('holdOrder: a new sort sorts at once, held order or not', async () => {
  await page.viewport(1280, 800);
  const props = { label: '排行榜', urlSync: false, columns: COLS, holdOrder: true, defaultSort: [{ key: 'score' as const }] };
  const { container, rerender } = render(<DataTable {...props} rows={ROWS} />);
  rerender(<DataTable {...props} rows={ROWS.map((r) => (r.id === 'c' ? { ...r, ms: 100 } : r))} />);
  await userEvent.click(screen.getByRole('button', { name: '執行時間' }));
  expect(names(container)[0]).toBe('第 7 組');
  expect(container.querySelector('.ui-dt-dot')).toBeNull();
});

test('isMine: a bar on the left and 「你」 after the name; in a box that scrolls it stays at the bottom while its place is below', async () => {
  await page.viewport(1280, 800);
  const many: Team[] = Array.from({ length: 30 }, (_, i) => ({ id: 't' + i, team: '隊伍 ' + (i + 1), score: 1000 - i * 10, ms: 900 + i, subs: i }));
  const { container } = render(
    <DataTable label="排行榜" urlSync={false} rows={many} columns={COLS} pageSize={100} isMine={(r) => r.id === 't24'} defaultSort={[{ key: 'score' }]} />,
  );
  const row = container.querySelector('[data-rid="t24"]') as HTMLElement;
  expect(row.classList.contains('is-mine')).toBe(true);
  expect(row.querySelector('.ui-dt-mine')?.textContent).toBe('你');
  expect(getComputedStyle(row.firstElementChild as Element).boxShadow).toContain('inset');
  const scroll = container.querySelector('.ui-dt-scroll') as HTMLElement;
  expect(scroll.scrollHeight).toBeGreaterThan(scroll.clientHeight);
  // Its place (row 25) is below the box: it is drawn at the box's bottom edge.
  expect(Math.round(box(row).bottom)).toBeLessThanOrEqual(Math.round(box(scroll).bottom));
  expect(box(row).bottom).toBeGreaterThan(box(scroll).bottom - 2 - 1);
  // Scrolled to it, it is back in its place.
  await act(async () => {
    scroll.scrollTop = scroll.scrollHeight;
  });
  const prev = container.querySelector('[data-rid="t23"]') as HTMLElement;
  expect(Math.round(box(row).top)).toBe(Math.round(box(prev).bottom));
});

test('cards={false}: a narrow table never turns into cards; it scrolls sideways, compact, the first columns kept', async () => {
  await page.viewport(390, 844);
  const { container } = render(
    <DataTable label="排行榜" urlSync={false} rows={ROWS} columns={COLS} cards={false} place stickyFirst search={false} isMine={(r) => r.id === 'c'} />,
  );
  const root = container.querySelector('.ui-dt') as HTMLElement;
  expect(root.classList.contains('is-cards')).toBe(false);
  expect(root.classList.contains('is-tableonly')).toBe(true);
  const scroll = container.querySelector('.ui-dt-scroll') as HTMLElement;
  expect(scroll.scrollWidth).toBeGreaterThan(scroll.clientWidth);
  const row = container.querySelector('.ui-dt-body .ui-dt-row') as HTMLElement;
  // 44 px and the 1 px line under it, as the 48 px of a standard row.
  expect(Math.round(box(row).height)).toBe(45);
  expect((container.querySelector('.ui-dt-body .ui-dt-bar') as HTMLElement).getBoundingClientRect().height).toBe(2);
  // The place and the team stay while the rest scrolls.
  const team = container.querySelector('.ui-dt-body [data-col="team"]') as HTMLElement;
  const left = box(team).left;
  await act(async () => {
    scroll.scrollLeft = 200;
  });
  expect(box(team).left).toBe(left);
  expect(box(team).right - box(scroll).left).toBeLessThan(box(scroll).width * 0.6);
});

type Hpl = { id: string; team: string; hpl?: number | null; text?: string };
const HPL: Hpl[] = [
  { id: 'a', team: '甲隊', hpl: 562.7123, text: '562.7' },
  { id: 'b', team: '乙隊' },
  { id: 'c', team: '丙隊', hpl: 12.5, text: '12.50' },
  { id: 'd', team: '丁隊', hpl: null },
];
const hplCol: DataTableColumn<Hpl> = { key: 'hpl', label: 'HPL', numeric: true, unit: 'GFLOPS', decimals: 1, better: 'higher', standing: true };
const places = (c: HTMLElement) => [...c.querySelectorAll('.ui-dt-body .ui-dt-place')].map((e) => e.textContent);

test('standing with fullText is as wide as without it: the number is not cut', async () => {
  await page.viewport(1280, 800);
  const width = async (col: DataTableColumn<Hpl>) => {
    const { container, unmount } = render(<DataTable label="排行榜" urlSync={false} rows={HPL} columns={[{ key: 'team', label: '隊伍' }, col]} />);
    await new Promise((r) => setTimeout(r, 100));
    const cells = [...container.querySelectorAll<HTMLElement>('.ui-dt-body [data-col="hpl"]')];
    for (const c of cells) expect(c.scrollWidth).toBeLessThanOrEqual(c.clientWidth + 1);
    const w = Math.round(box(cells[0]).width);
    unmount();
    return w;
  };
  const plain = await width(hplCol);
  expect(await width({ ...hplCol, fullText: (r) => (r.hpl ? `${r.hpl} GFLOPS` : '') })).toBe(plain);
});

test('rows with no value come last in both directions and get no place', async () => {
  await page.viewport(1280, 800);
  const { container } = render(<DataTable label="排行榜" urlSync={false} place rows={HPL} columns={[{ key: 'team', label: '隊伍' }, hplCol]} />);
  // In the rows' own order every row has a place.
  expect(places(container)).toEqual(['1', '2', '3', '4']);
  await userEvent.click(screen.getByRole('button', { name: 'HPL' }));
  expect(names(container)).toEqual(['甲隊', '丙隊', '乙隊', '丁隊']);
  expect(places(container)).toEqual(['1', '2', '-', '-']);
  await userEvent.click(screen.getByRole('button', { name: 'HPL' }));
  expect(names(container)).toEqual(['丙隊', '甲隊', '乙隊', '丁隊']);
  expect(places(container)).toEqual(['1', '2', '-', '-']);
});

test('no value last: text and date columns, a sortValue with none, and the next sort level between two without', async () => {
  await page.viewport(1280, 800);
  const rows = [
    { id: '1', team: '甲', day: undefined, note: '' },
    { id: '2', team: '乙', day: '2026-12-02', note: 'b' },
    { id: '3', team: '丙', day: undefined, note: 'a' },
    { id: '4', team: '丁', day: '2026-12-01', note: undefined },
  ];
  const cols: DataTableColumn<(typeof rows)[number]>[] = [
    { key: 'team', label: '隊伍' },
    { key: 'day', label: '日期', format: 'date' },
    { key: 'note', label: '備註', sortValue: (r) => r.note },
  ];
  const order = (sort: { key: 'day' | 'note'; dir: 'asc' | 'desc' }[]) => {
    const { container, unmount } = render(<DataTable label="表" urlSync={false} rows={rows} columns={cols} sort={sort} onSortChange={() => {}} />);
    const out = names(container).join('');
    unmount();
    return out;
  };
  expect(order([{ key: 'day', dir: 'asc' }])).toBe('丁乙甲丙');
  expect(order([{ key: 'day', dir: 'desc' }])).toBe('乙丁甲丙');
  expect(order([{ key: 'note', dir: 'asc' }])).toBe('丙乙甲丁');
  expect(order([{ key: 'note', dir: 'desc' }])).toBe('乙丙甲丁');
  expect(
    order([
      { key: 'day', dir: 'desc' },
      { key: 'note', dir: 'asc' },
    ]),
  ).toBe('乙丁丙甲');
});

test("valueText: the server's own text is shown, lined up and searched; the number still sorts and ranks", async () => {
  await page.viewport(1280, 800);
  const { container } = render(
    <DataTable
      label="排行榜"
      urlSync={false}
      rows={HPL}
      columns={[
        { key: 'team', label: '隊伍' },
        { ...hplCol, valueText: (r) => r.text ?? '' },
      ]}
    />,
  );
  const shown = () => [...container.querySelectorAll('.ui-dt-body .ui-dt-standing-n')].map((e) => e.textContent);
  expect(shown()).toEqual(['562.7', '12.50']);
  const rights = [...container.querySelectorAll('.ui-dt-standing-n')].map((e) => Math.round(box(e).right));
  expect(new Set(rights).size).toBe(1);
  expect([...container.querySelectorAll('.ui-dt-rank [aria-hidden]')].map((e) => e.textContent)).toEqual(['#1', '#2']);
  // No value: the dash, not valueText's empty string.
  expect(container.querySelectorAll('.ui-dt-body [data-col="hpl"] .ui-dt-none')).toHaveLength(2);
  await userEvent.type(screen.getByRole('searchbox'), '12.50');
  await vi.waitFor(() => expect(names(container)).toEqual(['丙隊']));
});

test("better: 'lower' writes 「越低越好」 after the name, in full, as a description and not part of the name", async () => {
  await page.viewport(1280, 800);
  const { container } = render(<DataTable label="排行榜" urlSync={false} rows={ROWS} columns={COLS} />);
  await new Promise((r) => setTimeout(r, 100));
  const hints = container.querySelectorAll<HTMLElement>('.ui-dt-lower');
  expect([...hints].map((h) => h.closest('[data-col]')?.getAttribute('data-col'))).toEqual(['ms']);
  const button = screen.getByRole('button', { name: '執行時間' });
  expect(button.getAttribute('aria-description')).toBe('越低越好');
  expect(button.scrollWidth).toBeLessThanOrEqual(button.clientWidth + 1);
  const label = button.querySelector('span') as HTMLElement;
  expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth + 1);
});

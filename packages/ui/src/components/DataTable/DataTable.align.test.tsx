import { afterEach, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { fireEvent, render, screen } from '@testing-library/react';
import { Button, Card, DataTable, Grid, KpiCard, Page } from '../../index';

afterEach(() => page.viewport(1280, 800));

const rows = Array.from({ length: 24 }, (_, i) => ({ id: i, name: `第 ${i + 1} 門課`, state: i % 2 ? 'open' : 'done' }));
const table = (n: number, summary = false) => (
  <Card padding={false}>
    <DataTable
      label="我開的課"
      rows={rows.slice(0, n)}
      columns={[
        { key: 'name', label: '課程' },
        { key: 'state', label: '狀態' },
      ]}
      filters={[{ key: 'state', label: '狀態', type: 'list' }]}
      summary={summary ? { key: 'state', items: [{ value: 'open', label: '開課中' }] } : undefined}
      bulkActions={() => <Button>刪除</Button>}
      action={<Button variant="primary">新增</Button>}
      urlSync={false}
    />
  </Card>
);
const box = (root: Element, q: string) => {
  const el = root.querySelector(q);
  if (!el) throw new Error('no ' + q);
  return el.getBoundingClientRect();
};
const near = (a: number, b: number, what: string) => expect(Math.abs(a - b), what).toBeLessThanOrEqual(1);

test('the tools, tabs, conditions and page numbers: on the edges of the table on phones, 16 px inside the frame from 600 px', async () => {
  for (const width of [390, 960, 1280, 1920]) {
    await page.viewport(width, 800);
    for (const summary of [false, true]) {
      const { container, unmount } = render(<Page>{table(24, summary)}</Page>);
      const outer = box(container, '.ui-dt-scroll');
      const inset = width < 600 ? 0 : 16;
      const edge = { left: outer.left + inset, right: outer.right - inset };
      const at = `${width} px${summary ? ', summary' : ''}`;
      for (const q of ['.ui-dt-tools > :first-child', '.ui-dt-foot']) near(box(container, q).left, edge.left, `${q} at ${at}`);
      near(box(container, '.ui-dt-primary').right, edge.right, `action at ${at}`);
      near(box(container, '.ui-dt-foot').right, edge.right, `page numbers at ${at}`);
      unmount();
    }
  }
});

test('with an action, the count and the other buttons stay beside it at the right end', async () => {
  for (const width of [960, 1920]) {
    await page.viewport(width, 800);
    const { container, unmount } = render(<Page>{table(2)}</Page>);
    const seen = [...(container.querySelector('.ui-dt-actions')?.children ?? [])].map((e) => e.getBoundingClientRect());
    // Count, fold, filter, sort, zoom, settings, action.
    expect(seen.length).toBe(7);
    for (let i = 1; i < seen.length; i++) expect(seen[i].left - seen[i - 1].right, `gap ${i} at ${width} px`).toBeLessThanOrEqual(9);
    unmount();
  }
});

test('a framed Card keeps 16 px beside the tools; the bulk bar keeps its padding in both', async () => {
  const { container, unmount } = render(
    <Grid columns={1}>
      <KpiCard label="課程" value={2} />
      {table(24)}
    </Grid>,
  );
  const card = box(container, '.ui-card');
  near(box(container, '.ui-dt-search').left, card.left + 16, 'search');
  near(box(container, '.ui-dt-foot').left, card.left + 16, 'page numbers');
  unmount();
  const { container: bare } = render(<Page>{table(24)}</Page>);
  fireEvent.click(bare.querySelector('.ui-dt-body [role="checkbox"]') as Element);
  const edge = box(bare, '.ui-dt-scroll');
  near(box(bare, '.ui-dt-bulk').left, edge.left, 'bulk bar');
  near(box(bare, '.ui-dt-bulk-lead').left, edge.left + 16, 'bulk count');
  // A condition applied: its chips start with the tools.
  fireEvent.click(bare.querySelector('.ui-dt-filterbtn') as Element);
  fireEvent.click(await screen.findByRole('checkbox', { name: /open/ }));
  await expect.poll(() => bare.querySelector('.ui-dt-chip')).not.toBeNull();
  near(box(bare, '.ui-dt-chip').left, box(bare, '.ui-dt-scroll').left + 16, 'chip');
});

test('fold: the tools not in use are put away, one in use, the settings and the action stay; remembered under storageKey', async () => {
  localStorage.removeItem('ui-dt-tools:fold-test');
  const draw = () =>
    render(
      <DataTable
        label="我開的課"
        rows={rows}
        columns={[
          { key: 'name', label: '課程' },
          { key: 'state', label: '狀態' },
          { key: 'id', label: '編號' },
        ]}
        filters={[{ key: 'state', label: '狀態', type: 'list' }]}
        action={<Button variant="primary">新增</Button>}
        storageKey="fold-test"
        urlSync={false}
      />,
    );
  const names = (root: Element) => [...root.querySelectorAll('.ui-dt-actions button')].map((b) => b.getAttribute('aria-label') ?? b.textContent);
  const { container, unmount } = draw();
  expect(names(container)).toEqual(['收合工具', '篩選', '排序', '放大表格', '更多表格操作', '新增']);
  fireEvent.click(screen.getByRole('button', { name: '收合工具' }));
  expect(names(container)).toEqual(['顯示所有工具', '更多表格操作', '新增']);
  // Sorted from the heading: the sort icon is back, in accent, with its count.
  fireEvent.click(screen.getByRole('button', { name: '課程' }));
  expect(names(container)).toEqual(['顯示所有工具', '排序：課程 由小到大', '更多表格操作', '新增']);
  const sort = container.querySelector('.ui-dt-sortbtn') as HTMLElement;
  expect(sort.classList.contains('is-active')).toBe(true);
  expect(sort.textContent).toBe('1');
  // Cleared in its own panel: the panel and its button stay.
  fireEvent.click(sort);
  fireEvent.click(await screen.findByRole('button', { name: '清除全部' }));
  expect(screen.getByRole('dialog', { name: '排序' })).toBeTruthy();
  expect(container.querySelector('.ui-dt-sortbtn')).toBe(sort);
  unmount();
  const again = draw();
  await expect.poll(() => names(again.container)).toEqual(['顯示所有工具', '更多表格操作', '新增']);
  localStorage.removeItem('ui-dt-tools:fold-test');
});

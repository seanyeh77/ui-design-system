import type * as React from 'react';
import { afterEach, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from '@testing-library/react';
import { Alert, Card, DangerZone, DataTable, Grid, KpiCard, Page, SearchField, setDensity, storedDensity, themeScript } from '../../index';

afterEach(() => {
  localStorage.removeItem('ui-density');
  document.documentElement.removeAttribute('data-density');
  document.documentElement.removeAttribute('data-density-setting');
});

const px = (el: Element, prop: string) => parseFloat(getComputedStyle(el).getPropertyValue(prop));

test.each([
  ['comfortable', 24, 32, 12],
  ['standard', 16, 24, 8],
  ['compact', 12, 16, 4],
] as const)(
  '%s: card padding %i, between blocks %i, title to content %i; a title is nearer to its content than to the next block',
  async (d, pad, gap, title) => {
    await page.viewport(1280, 800);
    setDensity(d);
    const { container } = render(
      <Page>
        <KpiCard label="淨資產" value={1245789} />
        <KpiCard label="本月支出" value={48200} />
      </Page>,
    );
    const kpi = container.querySelector('.ui-kpi') as HTMLElement;
    expect(px(kpi, 'padding-top')).toBe(pad);
    const [a, b] = [...container.querySelectorAll('.ui-kpi')].map((e) => e.getBoundingClientRect());
    expect(Math.round(b.top - a.bottom)).toBe(gap);
    expect(title).toBeLessThan(gap);
    expect(px(document.documentElement, '--title-gap')).toBe(title);
    expect(localStorage.getItem('ui-density')).toBe(d);
  },
);

test("'auto' follows the pointer (compact with a mouse) and is not stored; themeScript applies the stored density before paint", () => {
  setDensity('compact');
  setDensity('auto');
  expect(storedDensity()).toBe('auto');
  expect(localStorage.getItem('ui-density')).toBeNull();
  expect(document.documentElement.getAttribute('data-density')).toBe(matchMedia('(pointer: coarse)').matches ? 'standard' : 'compact');
  localStorage.setItem('ui-density', 'comfortable');
  document.documentElement.removeAttribute('data-density');
  new Function(themeScript)();
  expect(document.documentElement.getAttribute('data-density')).toBe('comfortable');
});

test('phones: KPI cards are edge-to-edge sections (no radius or shadow) with an 8 px band between them', async () => {
  await page.viewport(390, 844);
  const { container } = render(
    <div style={{ '--page-gutter': '16px', padding: '0 16px' } as React.CSSProperties}>
      <Page>
        <KpiCard label="淨資產" value={1245789} />
        <KpiCard label="本月支出" value={48200} />
      </Page>
    </div>,
  );
  const [a, b] = [...container.querySelectorAll<HTMLElement>('.ui-kpi')];
  expect(Math.round(a.getBoundingClientRect().width)).toBe(390);
  expect(getComputedStyle(a).boxShadow).toBe('none');
  expect(getComputedStyle(a).borderTopLeftRadius).toBe('0px');
  expect(Math.round(b.getBoundingClientRect().top - a.getBoundingClientRect().bottom)).toBe(8);
  await page.viewport(1280, 800);
});

test('a Card in a Page has one ground at every width, the page ground: on phones a line above it, from 600 px a frame of one line', async () => {
  const look = () => {
    const { container, unmount } = render(
      <div style={{ '--page-gutter': '16px', padding: '0 16px' } as React.CSSProperties}>
        <Page>
          <Card title="總覽">x</Card>
          <Card title="收支">x</Card>
        </Page>
      </div>,
    );
    // The second: on phones the page's first block has no line above it.
    const card = container.querySelectorAll('.ui-card')[1] as HTMLElement;
    const s = getComputedStyle(card);
    const r = { bg: s.backgroundColor, shadow: s.boxShadow, line: s.borderTopWidth, inset: Math.round(card.getBoundingClientRect().left) };
    unmount();
    return r;
  };
  await page.viewport(390, 844);
  const phone = look();
  await page.viewport(1280, 800);
  const desk = look();
  expect(phone).toEqual({ bg: 'rgba(0, 0, 0, 0)', shadow: 'none', line: '1px', inset: 16 });
  expect(desk).toMatchObject({ bg: 'rgba(0, 0, 0, 0)', line: '0px', inset: 16 });
  expect(desk.shadow).toMatch(/0px 0px 0px 1px$/);
});

test('a DataTable in card layout (600 px and up) inside a padded page Card keeps a box of its own: the table line and radius, no shadow', async () => {
  await page.viewport(700, 844);
  const { container } = render(
    <Page>
      <Card title="樓層">
        <DataTable
          rows={[{ id: 1, name: '1F', a: 1, b: 2, c: 3, d: 4 }]}
          columns={(['name', 'a', 'b', 'c', 'd'] as const).map((key) => ({ key, label: key, width: 200 }))}
        />
      </Card>
    </Page>,
  );
  await expect.poll(() => container.querySelector('.ui-dt.is-cards')).not.toBeNull();
  const s = getComputedStyle(container.querySelector('.ui-dt-scroll') as Element);
  expect({ radius: s.borderTopLeftRadius, line: s.borderTopWidth, shadow: s.boxShadow }).toEqual({
    radius: px(document.documentElement, '--radius-md') + 'px',
    line: '1px',
    shadow: 'none',
  });
});

test('desktop: KPI cards stay cards; other page blocks have a frame of one line, no floating shadow; cards inside components keep theirs', async () => {
  await page.viewport(1280, 800);
  const { container } = render(
    <Page>
      <Grid columns={2}>
        <KpiCard label="淨資產" value={1245789} />
        <KpiCard label="本月支出" value={48200} />
      </Grid>
      <Card title="每月支出">
        <div style={{ height: 40 }} />
      </Card>
    </Page>,
  );
  expect(getComputedStyle(container.querySelector('.ui-kpi') as Element).boxShadow).not.toBe('none');
  const card = container.querySelector('.ui-card') as HTMLElement;
  expect(getComputedStyle(card).boxShadow).toMatch(/0px 0px 0px 1px$/);
  expect(getComputedStyle(card).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  expect(getComputedStyle(card).borderTopWidth).toBe('0px');
  expect(px(card, 'border-top-left-radius')).toBeGreaterThan(0);
  const loose = render(<Card title="對話框裡">x</Card>).container.querySelector('.ui-card') as HTMLElement;
  expect(getComputedStyle(loose).boxShadow).not.toBe('none');
});

test('phones: an Alert or DangerZone among the sections is a section too (no floating card between them)', async () => {
  await page.viewport(390, 844);
  const { container } = render(
    <div style={{ '--page-gutter': '16px', padding: '0 16px' } as React.CSSProperties}>
      <Page>
        <Card title="收支">x</Card>
        <Alert tone="info">這個月還有 3 筆未分類。</Alert>
        <DangerZone title="刪除帳戶" description="刪除後無法復原。" onAction={() => {}} confirm={{ title: '刪除帳戶？', body: '刪除後無法復原。' }} />
      </Page>
    </div>,
  );
  for (const el of container.querySelectorAll<HTMLElement>('.ui-alert, .ui-danger')) {
    expect(Math.round(el.getBoundingClientRect().width), el.className).toBe(390);
    expect(getComputedStyle(el).boxShadow).toBe('none');
    expect(getComputedStyle(el).borderTopLeftRadius).toBe('0px');
  }
  await page.viewport(1280, 800);
});

test('desktop: a Card in the same Grid as KPI cards keeps its frame, so a row has one look', async () => {
  await page.viewport(1280, 800);
  const { container } = render(
    <Page>
      <Grid columns={[2, 1]} align="stretch">
        <Card title="淨資產">
          <div style={{ height: 120 }} />
        </Card>
        <Page>
          <KpiCard label="本月收入" value={52000} />
          <KpiCard label="本月支出" value={48200} />
        </Page>
      </Grid>
      <Card title="最近交易">x</Card>
    </Page>,
  );
  const [inRow, alone] = [...container.querySelectorAll<HTMLElement>('.ui-card')];
  expect(getComputedStyle(inRow).boxShadow).toBe(getComputedStyle(container.querySelector('.ui-kpi') as Element).boxShadow);
  expect(getComputedStyle(inRow).borderTopWidth).toBe('0px');
  expect(getComputedStyle(alone).boxShadow).toMatch(/0px 0px 0px 1px$/);
});

test.each(['compact', 'standard', 'comfortable'] as const)('%s: Grid columns are at least 24 px apart, rows keep block-gap', async (d) => {
  await page.viewport(1280, 800);
  setDensity(d);
  const { container } = render(
    <Grid columns={[2, 1]}>
      <Card title="評測項目">內容</Card>
      <Card title="技術規格">內容</Card>
      <Card title="紀錄">內容</Card>
    </Grid>,
  );
  const [a, b, c] = [...container.querySelectorAll('.ui-card')].map((e) => e.getBoundingClientRect());
  expect(Math.round(b.left - a.right)).toBeGreaterThanOrEqual(24);
  expect(Math.round(c.top - a.bottom)).toBe(px(document.documentElement, '--block-gap'));
});

const phoneGrid = (cards: React.ReactNode, columns: 1 | 4 = 4) =>
  render(
    <div style={{ '--page-gutter': '16px', padding: '0 16px' } as React.CSSProperties}>
      <Grid columns={columns}>{cards}</Grid>
    </div>,
  );
/** Left edge and width of every KPI card. */
const spots = (root: Element) =>
  [...root.querySelectorAll('.ui-kpi')].map((e) => e.getBoundingClientRect()).map((r) => [Math.round(r.left), Math.round(r.width)]);
const kpis = (n: number, value = 1284000) => Array.from({ length: n }, (_, i) => <KpiCard key={i} label={`項目 ${i + 1}`} value={value} unit="元" />);

test('phones: KPI cards of a Grid go two in a row, an odd last one takes the row; one column stays one', async () => {
  await page.viewport(390, 844);
  const left = [16, 175];
  const right = [199, 175];
  const row = [16, 358];
  const two = phoneGrid(kpis(2));
  expect(spots(two.container)).toEqual([left, right]);
  expect(px(two.container.querySelector('.ui-kpi') as Element, 'border-top-left-radius')).toBeGreaterThan(0);
  two.unmount();
  const three = phoneGrid(kpis(3));
  expect(spots(three.container)).toEqual([left, right, row]);
  three.unmount();
  const hero = phoneGrid([<KpiCard key="h" size="hero" label="淨資產" value={5} />, ...kpis(3)]);
  expect(spots(hero.container)).toEqual([row, left, right, row]);
  hero.unmount();
  const one = phoneGrid(kpis(1));
  expect(spots(one.container)).toEqual([[0, 390]]);
  one.unmount();
  const column = phoneGrid(kpis(2), 1);
  expect(spots(column.container)).toEqual([
    [0, 390],
    [0, 390],
  ]);
  column.unmount();
  await page.viewport(1280, 800);
});

test('phones: a figure too long for half the width puts the KPI cards back in one column, and a shorter one pairs them again', async () => {
  await page.viewport(390, 844);
  const cards = (value: number) => [
    <KpiCard key="a" label="淨資產" value={value} format="money" compact={false} />,
    <KpiCard key="b" label="本月支出" value={48200} format="money" />,
  ];
  const grid = (value: number) => (
    <div style={{ '--page-gutter': '16px', padding: '0 16px' } as React.CSSProperties}>
      <Grid columns={4}>{cards(value)}</Grid>
    </div>
  );
  const { container, rerender } = render(grid(1284000000));
  const widths = () => spots(container).map((x) => x[1]);
  await expect.poll(widths).toEqual([390, 390]);
  // It stays: the figure fits one column, and that alone does not pair them again.
  await new Promise((r) => setTimeout(r, 100));
  expect(widths()).toEqual([390, 390]);
  rerender(grid(1284));
  await expect.poll(widths).toEqual([175, 175]);
  // Whole figures, never cut.
  await expect.poll(() => [...container.querySelectorAll('.ui-kpi-value')].every((v) => v.scrollWidth <= v.clientWidth)).toBe(true);
  await page.viewport(1280, 800);
});

test('phones: DataTable cards in a frameless Card run edge to edge, their text level with the page, each row at least 48 px', async () => {
  await page.viewport(390, 844);
  const { container } = render(
    <div style={{ '--page-gutter': '16px', padding: '0 16px' } as React.CSSProperties}>
      <Page>
        <Card title="樓層">
          <DataTable rows={[{ id: 1, name: '1F' }]} columns={[{ key: 'name', label: '名稱' }]} />
        </Card>
      </Page>
    </div>,
  );
  await expect.poll(() => container.querySelector('.ui-dt.is-cards')).not.toBeNull();
  const box = container.querySelector('.ui-dt-scroll') as Element;
  expect([box.getBoundingClientRect().left, box.getBoundingClientRect().width]).toEqual([0, 390]);
  expect(container.querySelector('.ui-dt-body .ui-dt-cell')?.getBoundingClientRect().left).toBe(16);
  expect(container.querySelector('.ui-dt-body .ui-dt-row')?.getBoundingClientRect().height).toBeGreaterThanOrEqual(48);
  await page.viewport(1280, 800);
});

test('phones: fields on DataTable cards sit close, but a long text keeps 4 px before and after it', async () => {
  await page.viewport(390, 844);
  const columns = [
    { key: 'name', label: '名稱' },
    { key: 'a', label: '甲' },
    { key: 'b', label: '乙' },
    { key: 'c', label: '丙', long: true },
    { key: 'd', label: '丁' },
  ] as const;
  const { container } = render(<DataTable rows={[{ id: 1, name: '1F', a: '1', b: '2', c: '長文字', d: '4' }]} columns={[...columns]} />);
  await expect.poll(() => container.querySelector('.ui-dt.is-cards')).not.toBeNull();
  const top = (key: string) => px(container.querySelector(`[data-rid] [data-col="${key}"]`) as Element, 'margin-top');
  expect(['a', 'b', 'c', 'd'].map(top)).toEqual([0, 0, 4, 4]);
  await page.viewport(1280, 800);
});

test('phones: a frameless Card has half the padding above and below; the first block of the page has no line or padding above', async () => {
  const card = (t: string, flush = false) => (
    <Card title={t} padding={flush ? false : undefined}>
      <div>{t}</div>
    </Card>
  );
  const top = (el: Element) => {
    const c = getComputedStyle(el);
    const h = getComputedStyle(el.querySelector('.ui-card-head') as Element);
    return [parseFloat(c.borderTopWidth), parseFloat(c.paddingTop) + parseFloat(h.paddingTop)];
  };
  const pages = {
    first: (
      <Page>
        {card('一')}
        {card('二')}
        {card('三', true)}
      </Page>
    ),
    flush: <Page>{card('一', true)}</Page>,
    grid: (
      <Page>
        <Grid columns={[2, 1]}>
          <Page>
            {card('一')}
            {card('二')}
          </Page>
          <Page>{card('三')}</Page>
        </Grid>
      </Page>
    ),
    // Something above the Page that is not a block: no line under it.
    list: (
      <Page>
        <SearchField value="" onChange={() => {}} />
        <Grid columns={3}>
          {card('一')}
          {card('二')}
          {card('三')}
        </Grid>
      </Page>
    ),
    after: (
      <>
        <p>前面</p>
        <Page>{card('一')}</Page>
      </>
    ),
  };
  document.documentElement.dataset.density = 'standard';
  await page.viewport(390, 800);
  const read = (k: keyof typeof pages) => {
    const { container, unmount } = render(pages[k]);
    const out = [...container.querySelectorAll('.ui-card')].map(top);
    unmount();
    return out;
  };
  expect(read('first')).toEqual([
    [0, 0],
    [1, 8],
    [1, 8],
  ]);
  expect(read('flush')).toEqual([[0, 0]]);
  expect(read('grid')).toEqual([
    [0, 0],
    [1, 8],
    [1, 8],
  ]);
  expect(read('after')).toEqual([[0, 8]]);
  // A search field over a grid of cards: a line only between two cards.
  expect(read('list')).toEqual([
    [0, 8],
    [1, 8],
    [1, 8],
  ]);
  await page.viewport(1280, 800);
  expect(read('first')).toEqual([
    [0, 16],
    [0, 16],
    [0, 16],
  ]);
  delete document.documentElement.dataset.density;
});

test.each([
  [[2, 1], 1],
  [[1, 2], 0],
  [[3, 2], null],
] as const)(
  'Grid %j: only a column at most half as wide has Cards without a frame, a line between two, the block distance on both sides of it',
  async (columns, aside) => {
    await page.viewport(1280, 800);
    const column = (k: string) => (
      <Page key={k}>
        <Card title={k + '一'}>x</Card>
        <Card title={k + '二'}>x</Card>
      </Page>
    );
    const { container } = render(<Grid columns={columns}>{[column('左'), column('右')]}</Grid>);
    const gap = px(document.documentElement, '--block-gap');
    [...container.querySelectorAll('.ui-grid > .ui-page')].forEach((col, i) => {
      const [a, b] = [...col.querySelectorAll('.ui-card')];
      const s = [a, b].map((e) => getComputedStyle(e));
      if (i !== aside) return s.forEach((x) => expect([x.borderTopWidth, x.boxShadow === 'none']).toEqual(['0px', false]));
      expect(s.map((x) => [x.borderTopWidth, x.boxShadow, x.paddingLeft])).toEqual([
        ['0px', 'none', '0px'],
        ['1px', 'none', '0px'],
      ]);
      expect(b.getBoundingClientRect().top - a.getBoundingClientRect().bottom).toBe(gap);
      expect(px(b, 'padding-top')).toBe(gap);
    });
  },
);

test('a table that is a whole block: its headings are the top of the frame; no lines between the columns', async () => {
  await page.viewport(1280, 800);
  const { container } = render(
    <Page>
      <Card padding={false}>
        <DataTable
          label="關卡"
          rows={[{ id: 1, name: '一', n: 2 }]}
          columns={[
            { key: 'name', label: '名稱' },
            { key: 'n', label: '數量' },
          ]}
          search={false}
          toolbar={false}
        />
      </Card>
    </Page>,
  );
  const card = container.querySelector('.ui-card') as Element;
  expect((container.querySelector('.ui-dt-head') as Element).getBoundingClientRect().top).toBe(card.getBoundingClientRect().top);
  for (const cell of container.querySelectorAll('.ui-dt-cell')) expect(getComputedStyle(cell).borderRightWidth).toBe('0px');
});

test('Card footer: in a row of cards the facts and buttons are level, at the bottom, whatever the length of the text', async () => {
  await page.viewport(1280, 800);
  const { container } = render(
    <Grid columns={3}>
      {['短。', '從執行第一個容器開始，學會部署自己的服務，最後寫一份部署報告，由管理者批改後給意見。'.repeat(2), '中等長度的說明。'].map((t) => (
        <Card key={t} title="課程" footer={<button type="button">查看課程</button>}>
          {t}
        </Card>
      ))}
    </Grid>,
  );
  const tops = [...container.querySelectorAll('.ui-card-foot button')].map((e) => Math.round(e.getBoundingClientRect().top));
  expect(new Set(tops).size).toBe(1);
});

test('phones: without side padding on the page, the rows of a table in a Card start where its title does, unless they can have a ground', async () => {
  await page.viewport(412, 900);
  const table = (selectable: boolean) => (
    <Card title="交易" padding={false}>
      <DataTable toolbar={false} rows={[{ id: 1, name: '甲' }]} columns={[{ key: 'name', label: '名稱' }]} bulkActions={selectable ? () => null : undefined} />
    </Card>
  );
  const { container } = render(
    <Page>
      {table(false)}
      {table(true)}
    </Page>,
  );
  await expect.poll(() => container.querySelectorAll('.ui-dt.is-cards').length).toBe(2);
  expect([...container.querySelectorAll('.ui-dt-body .ui-dt-row')].map((e) => px(e, 'padding-left'))).toEqual([0, 16]);
  await page.viewport(1280, 800);
});

test('phones: a table that ends a padded Card has no line under it, and its lines are as wide as the line between two Cards', async () => {
  await page.viewport(412, 900);
  const table = (
    <DataTable
      toolbar={false}
      rows={[
        { id: 1, name: '甲', a: 1 },
        { id: 2, name: '乙', a: 2 },
      ]}
      columns={[
        { key: 'name', label: '卡片' },
        { key: 'a', label: '金額', numeric: true },
      ]}
    />
  );
  const { container } = render(
    <div style={{ '--page-gutter': '16px', padding: '0 16px' } as React.CSSProperties}>
      <Page>
        <Card title="最後是表格">說明{table}</Card>
        <Card title="最後是說明">
          {table}
          <div>說明</div>
        </Card>
        <Card title="有頁尾" footer="更新於 10:00">
          {table}
        </Card>
        <Card title="滿版" padding={false}>
          {table}
        </Card>
      </Page>
    </div>,
  );
  await expect.poll(() => container.querySelectorAll('.ui-dt.is-cards').length).toBe(4);
  const scrolls = [...container.querySelectorAll('.ui-dt-scroll')];
  expect(scrolls.map((e) => px(e, 'border-top-width'))).toEqual([1, 1, 1, 1]);
  expect(scrolls.map((e) => px(e, 'border-bottom-width'))).toEqual([0, 1, 1, 0]);
  // A selected row's ground reaches the screen's edges, padless Card or not; only its line starts where the page's content does.
  expect(scrolls.map((e) => e.getBoundingClientRect().width)).toEqual([412, 412, 412, 412]);
  expect(scrolls.map((e) => getComputedStyle(e).backgroundColor)).toEqual(Array(4).fill('rgba(0, 0, 0, 0)'));
  const title = container.querySelector('.ui-card-title') as Element;
  for (const el of scrolls.flatMap((e) => [e, e.querySelectorAll('.ui-dt-body .ui-dt-row')[1]])) {
    const s = getComputedStyle(el);
    expect(s.borderTopWidth).toBe('1px');
    expect(s.borderImageSource).toMatch(/16px.*calc\(100% - 16px\)/);
  }
  for (const row of container.querySelectorAll('.ui-dt-body .ui-dt-row'))
    expect(row.getBoundingClientRect().left + px(row, 'padding-left')).toBe(title.getBoundingClientRect().left);
  expect(getComputedStyle(container.querySelector('.ui-card.is-flush') as Element).overflow).toBe('visible');
  await page.viewport(1280, 800);
});

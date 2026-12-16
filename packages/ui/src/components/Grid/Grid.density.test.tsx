import type * as React from 'react';
import { afterEach, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from '@testing-library/react';
import { Alert, Card, DangerZone, DataTable, Grid, KpiCard, Page, setDensity, storedDensity, themeScript } from '../../index';

afterEach(() => {
  localStorage.removeItem('ui-density');
  document.documentElement.removeAttribute('data-density');
  document.documentElement.removeAttribute('data-density-setting');
});

const px = (el: Element, prop: string) => parseFloat(getComputedStyle(el).getPropertyValue(prop));

test.each([
  ['comfortable', 24, 24, 12],
  ['standard', 16, 16, 8],
  ['compact', 12, 8, 4],
] as const)('%s: card padding %i, between blocks %i, title to content %i; between blocks never more than the padding', async (d, pad, gap, title) => {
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
  expect(gap).toBeLessThanOrEqual(pad);
  expect(px(document.documentElement, '--title-gap')).toBe(title);
  expect(localStorage.getItem('ui-density')).toBe(d);
});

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

test('a Card in a Page has one ground at every width: no frame, the page ground, a line above, inside the side padding', async () => {
  const look = () => {
    const { container, unmount } = render(
      <div style={{ '--page-gutter': '16px', padding: '0 16px' } as React.CSSProperties}>
        <Page>
          <Card title="收支">x</Card>
        </Page>
      </div>,
    );
    const card = container.querySelector('.ui-card') as HTMLElement;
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
  expect(desk).toEqual(phone);
});

test('a DataTable in card layout inside a frameless page Card keeps a box of its own: the table line and radius, no shadow', async () => {
  await page.viewport(390, 844);
  const { container } = render(
    <Page>
      <Card title="樓層">
        <DataTable rows={[{ id: 1, name: '1F' }]} columns={[{ key: 'name', label: '名稱' }]} />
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

test('desktop: KPI cards stay cards; other page blocks lose their frame and get a line above; cards inside components keep theirs', async () => {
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
  expect(getComputedStyle(card).boxShadow).toBe('none');
  expect(getComputedStyle(card).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  expect(getComputedStyle(card).borderTopWidth).toBe('1px');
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
  expect(getComputedStyle(inRow).boxShadow).not.toBe('none');
  expect(getComputedStyle(inRow).borderTopWidth).toBe('0px');
  expect(getComputedStyle(alone).boxShadow).toBe('none');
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

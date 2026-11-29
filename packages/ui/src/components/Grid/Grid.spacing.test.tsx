import { expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from '@testing-library/react';
import { Alert, Card, Grid, Page } from '../../index';

// Two neighbouring blocks on a page are always the same distance apart, whatever stacks them: a Page, the rows of a
// Grid, a Grid folded into one column, or a Page inside a Grid.
function Screen() {
  const card = (t: string) => (
    <Card key={t} title={t}>
      <div style={{ height: 60 }} />
    </Card>
  );
  return (
    <Page>
      {card('總覽')}
      <Grid columns={[2, 1]}>
        <Page>{['支出', '收入', '結餘'].map(card)}</Page>
        <Page>{['帳戶', '預算', '提醒'].map(card)}</Page>
      </Grid>
      <Alert tone="info">這個月還有 3 筆未分類。</Alert>
      {card('最近交易')}
    </Page>
  );
}

/** Vertical gaps between blocks one under the other in the same column. */
function gaps(): number[] {
  const blocks = [...document.querySelectorAll<HTMLElement>('.ui-card, .ui-alert')].map((el) => el.getBoundingClientRect());
  const out: number[] = [];
  for (const a of blocks) {
    const below = blocks
      .filter((b) => b.top >= a.bottom - 1 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > Math.min(a.width, b.width) / 2)
      .sort((x, y) => x.top - y.top)[0];
    if (below) out.push(Math.round(below.top - a.bottom));
  }
  return out;
}

test.each([390, 412, 1280])('%i px: every vertical gap between neighbouring blocks is the same', async (w) => {
  await page.viewport(w, 900);
  const { unmount } = render(<Screen />);
  const g = gaps();
  expect(g.length).toBeGreaterThan(5);
  expect([...new Set(g)], `gaps ${g.join(', ')}`).toHaveLength(1);
  expect(g[0]).toBe(w < 600 ? 16 : 32);
  unmount();
  await page.viewport(1280, 800);
});

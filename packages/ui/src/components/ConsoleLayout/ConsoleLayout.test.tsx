import { expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import { page } from 'vitest/browser';
import * as React from 'react';
import { Card, ConsoleLayout, KpiCard, Tag } from '../../index';
import { cssZoom } from '../../internal/util';
import { consoleZoom } from './ConsoleLayout';

test('zoom is 1 up to 1440 × 900, grows with the screen, at most 1.5', () => {
  expect(consoleZoom(1366, 768)).toBe(1);
  expect(consoleZoom(1440, 900)).toBe(1);
  expect(consoleZoom(1920, 1080)).toBe(1.2);
  expect(consoleZoom(3840, 2160)).toBe(1.5);
});

function Demo({ height }: { height: number }) {
  return (
    <div style={{ height }}>
      {/* The layout fills its parent here (the test page), not the screen. */}
      <style>{'.test-console{height:100%}'}</style>
      <ConsoleLayout
        className="test-console"
        title="機房監控"
        status="AI 最佳化中"
        clock="即時"
        main={<div>主視覺</div>}
        side={<div>時間控制</div>}
        bottom={<div>底列</div>}
        extras={[{ id: 'a', minHeight: 1040, node: <div>卡 A</div> }]}
      />
    </div>
  );
}

test('one heading; extra cards only on tall screens; the side panel is labelled', async () => {
  await page.viewport(1280, 800);
  const { rerender } = render(<Demo height={800} />);
  expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual(['機房監控']);
  expect(screen.getByRole('complementary', { name: '側欄' }).textContent).toContain('時間控制');
  expect(screen.queryByText('卡 A')).toBeNull();
  rerender(<Demo height={1100} />);
  await expect.poll(() => screen.queryByText('卡 A') != null).toBe(true);
});

test('phones get one column with every card, no side panel', async () => {
  await page.viewport(390, 844);
  render(<Demo height={844} />);
  await expect.poll(() => screen.queryByRole('complementary')).toBeNull();
  expect(screen.getByText('卡 A')).not.toBeNull();
  expect(screen.queryByRole('button', { name: '全螢幕' })).toBeNull();
  await page.viewport(1280, 800);
});

test('landmarks: the title is the h1; the main view and the bottom row are in main, on phones the whole column', async () => {
  await page.viewport(1280, 800);
  const { unmount } = render(<Demo height={800} />);
  expect(screen.getByRole('heading', { level: 1, name: '機房監控' })).toBeTruthy();
  const main = screen.getByRole('main');
  expect(main.textContent).toContain('主視覺');
  expect(main.textContent).toContain('底列');
  expect(main.textContent).not.toContain('時間控制');
  // The bottom row is still laid out under the main view.
  const view = screen.getByText('主視覺').getBoundingClientRect();
  expect(screen.getByText('底列').getBoundingClientRect().top).toBeGreaterThanOrEqual(view.bottom);
  unmount();
  await page.viewport(390, 844);
  render(<Demo height={844} />);
  await expect.poll(() => screen.getByRole('main').textContent?.includes('時間控制')).toBe(true);
});

function Sized({ w, h, ...p }: { w: number; h: number } & Partial<React.ComponentProps<typeof ConsoleLayout>>) {
  return (
    <div style={{ width: w, height: h }}>
      <style>{'.test-console{height:100%}'}</style>
      <ConsoleLayout
        className="test-console"
        title="機房監控"
        status="AI 最佳化中"
        clock="16:24 即時"
        kpis={['預測誤差', 'PUE', '今日節能', '冷卻負載'].map((l) => (
          <div key={l} className="ui-kpi" style={{ minWidth: 150 }}>
            {l}
          </div>
        ))}
        main={<div className="ui-card">主視覺</div>}
        side={<div className="ui-card">時間控制</div>}
        {...p}
      />
    </div>
  );
}

test('stacked below 1100 px of layout by default (the main view would be under 700 px), stackedBelow and mode change it', async () => {
  await page.viewport(1280, 900);
  const root = () => document.querySelector('.ui-console') as HTMLElement;
  const { rerender } = render(<Sized w={1000} h={800} />);
  await expect.poll(() => root().classList.contains('is-stacked')).toBe(true);
  rerender(<Sized w={1100} h={800} />);
  await expect.poll(() => root().classList.contains('is-stacked')).toBe(false);
  rerender(<Sized w={1000} h={800} stackedBelow={900} />);
  await expect.poll(() => root().classList.contains('is-stacked')).toBe(false);
  rerender(<Sized w={1280} h={800} mode="stacked" />);
  await expect.poll(() => root().classList.contains('is-stacked')).toBe(true);
  rerender(<Sized w={700} h={800} mode="console" />);
  await expect.poll(() => root().classList.contains('is-stacked')).toBe(false);
});

test('the top bar is never wider than the layout: what does not fit goes to the next line', async () => {
  await page.viewport(1280, 900);
  for (const w of [700, 900, 1100, 1280]) {
    const { unmount } = render(<Sized w={w} h={800} mode="console" />);
    const top = document.querySelector('.ui-console-top') as HTMLElement;
    const edge = top.getBoundingClientRect().right;
    await expect.poll(() => Math.max(...[...top.querySelectorAll('*')].map((e) => e.getBoundingClientRect().right))).toBeLessThanOrEqual(edge + 1);
    unmount();
  }
});

test('extras show only where they fit under the side cards at their own height; the side panel never has to scroll for them', async () => {
  await page.viewport(1280, 900);
  const card = (h: number, t: string) => (
    <div className="ui-card" style={{ height: h }}>
      {t}
    </div>
  );
  // minHeight 0: the old rule (logical height ≥ minHeight) would show both.
  const extras = [
    { id: 'a', minHeight: 0, node: card(300, '卡 A') },
    { id: 'b', minHeight: 0, node: card(300, '卡 B') },
  ];
  const { rerender } = render(<Sized w={1280} h={800} side={card(300, '時間控制')} extras={extras} />);
  const side = () => document.querySelector('.ui-console-side') as HTMLElement;
  const shown = () => [...side().querySelectorAll('.ui-console-extra:not(.is-out)')].map((x) => x.textContent);
  await expect.poll(shown).toEqual(['卡 A']);
  expect(side().scrollHeight).toBeLessThanOrEqual(side().clientHeight);
  // The one out of sight is not read or focused.
  expect(side().querySelector('.ui-console-extra.is-out')?.hasAttribute('inert')).toBe(true);
  rerender(<Sized w={1280} h={1200} side={card(300, '時間控制')} extras={extras} />);
  await expect.poll(shown).toEqual(['卡 A', '卡 B']);
});

test('the zoom follows the window, not a layout an app lets grow with its content; stacked never zooms', async () => {
  await page.viewport(1600, 800);
  const tall = <div className="ui-card" style={{ height: 2400 }} />;
  const { unmount } = render(
    <div style={{ width: 1600 }}>
      <style>{'.test-flow{height:auto;overflow:visible}'}</style>
      <ConsoleLayout className="test-flow" title="機房監控" main={<div>主視覺</div>} side={tall} />
    </div>,
  );
  const frame = () => getComputedStyle(document.querySelector('.ui-console-frame') as HTMLElement).zoom;
  // 1600 × 800: min(1600 / 1440, 800 / 900) is under 1.
  await expect.poll(frame).toBe('1');
  unmount();
  await page.viewport(1920, 1080);
  render(<Sized w={1920} h={1080} mode="stacked" />);
  await expect.poll(frame).toBe('1');
  await page.viewport(1280, 800);
});

test('visually hidden text in a scrolled side panel stays inside it: the page does not scroll', async () => {
  await page.viewport(1280, 700);
  render(
    <div style={{ width: 1280, height: 700 }}>
      <style>{'.test-console{height:100%}'}</style>
      <ConsoleLayout
        className="test-console"
        title="機房監控"
        main={<div>主視覺</div>}
        side={
          <div className="ui-card" style={{ height: 1600 }}>
            <span className="ui-visually-hidden" style={{ marginTop: 1500, display: 'block' }}>
              說明
            </span>
          </div>
        }
      />
    </div>,
  );
  const root = document.scrollingElement as HTMLElement;
  await expect.poll(() => root.scrollHeight).toBeLessThanOrEqual(window.innerHeight + 1);
  await page.viewport(1280, 800);
});

// The guarantees of the README's 「響應式的保證」, on a full screen (100dvh, no test class) with real cards.
function Full() {
  const kpi = (l: string, v: number) => <KpiCard key={l} size="compact" label={l} value={v} decimals={1} unit="°C" target="目標 ≤ 0.5 °C" />;
  return (
    <ConsoleLayout
      title="設施監控"
      tags={<Tag icon="info">示範資料</Tag>}
      status="AI 最佳化中"
      clock="16:24 即時"
      kpis={[kpi('預測誤差', 0.4), kpi('PUE', 1.4), kpi('今日節能', 186), kpi('冷卻負載', 72)]}
      main={
        <Card title="設施分區">
          <div style={{ height: 240 }}>分區</div>
        </Card>
      }
      side={[
        <Card key="t" title="時間">
          <div style={{ height: 180 }} />
        </Card>,
        <Card key="e" title="事件">
          <div style={{ height: 260 }} />
        </Card>,
      ]}
      bottom={
        <Card title="趨勢">
          <div style={{ height: 200 }} />
        </Card>
      }
      extras={[300, 420].map((h, i) => ({
        id: 'x' + i,
        node: (
          <Card title={'額外 ' + i}>
            <div style={{ height: h }} />
          </Card>
        ),
      }))}
    />
  );
}

test('responsive guarantees from 360 × 640 to 2560 × 1440', async () => {
  const sizes = [360, 600, 830, 1024, 1100, 1280, 1440, 1920, 2560].flatMap((w) => [640, 900, 1440].map((h) => [w, h] as const));
  const problems: string[] = [];
  for (const [w, h] of sizes) {
    await page.viewport(w, h);
    const { unmount } = render(<Full />);
    const root = document.querySelector('.ui-console') as HTMLElement;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const at = `${w}×${h}`;
    const stacked = root.classList.contains('is-stacked');
    const doc = document.scrollingElement as HTMLElement;
    if (doc.scrollWidth > innerWidth + 1) problems.push(`${at}: the page scrolls sideways`);
    if (!stacked && doc.scrollHeight > innerHeight + 1) problems.push(`${at}: the full-screen layout scrolls`);
    const top = root.querySelector('.ui-console-top') as HTMLElement;
    const edge = top.getBoundingClientRect().right;
    if ([...top.querySelectorAll('*')].some((e) => e.getBoundingClientRect().right > edge + 1)) problems.push(`${at}: the top bar overflows`);
    const cards = [...root.querySelectorAll<HTMLElement>('.ui-console-frame .ui-card')].filter((c) => getComputedStyle(c).visibility !== 'hidden');
    const rects = cards.map((c) => c.getBoundingClientRect());
    rects.forEach((a, i) =>
      rects.slice(i + 1).forEach((b) => {
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) problems.push(`${at}: cards overlap`);
      }),
    );
    const side = root.querySelector('.ui-console-side') as HTMLElement | null;
    if (side) {
      for (const c of side.querySelectorAll<HTMLElement>(':scope > .ui-card'))
        if (c.scrollHeight > c.clientHeight + 1) problems.push(`${at}: a side card is cut`);
      if (side.querySelector('.ui-console-extra:not(.is-out)') && side.scrollHeight > side.clientHeight + 1) problems.push(`${at}: an extra card does not fit`);
      const mainCard = root.querySelector('.ui-console-main > *') as HTMLElement;
      if (mainCard.getBoundingClientRect().width / cssZoom(mainCard) < 700 - 1) problems.push(`${at}: the main view is under 700 px wide`);
    }
    unmount();
  }
  expect(problems).toEqual([]);
  await page.viewport(1280, 800);
}, 120_000);

test('without a bottom row the main view reaches the bottom, level with the side panel (no empty row or gap)', async () => {
  await page.viewport(1280, 900);
  render(<Sized w={1280} h={900} bottom={undefined} />);
  const mainCard = document.querySelector('.ui-console-main') as HTMLElement;
  const side = document.querySelector('.ui-console-side') as HTMLElement;
  await expect.poll(() => Math.round(side.getBoundingClientRect().bottom - mainCard.getBoundingClientRect().bottom)).toBe(12);
  // 12 px: the side panel's own padding below its cards (the shadow room), the same as the frame's padding.
  const frame = document.querySelector('.ui-console-frame') as HTMLElement;
  expect(Math.round(frame.getBoundingClientRect().bottom - mainCard.getBoundingClientRect().bottom)).toBe(12);
});

function Bar({ title = '設施監控', n = 3, big = false, replay = false }: { title?: string; n?: number; big?: boolean; replay?: boolean }) {
  return (
    <div style={{ height: 800 }}>
      <style>{'.test-console{height:100%}'}</style>
      <ConsoleLayout
        className="test-console"
        fixedTop
        title={title}
        tags={<Tag icon="info">示範資料</Tag>}
        status={replay ? '回放中，控制暫停' : 'AI 最佳化中'}
        kpis={Array.from({ length: n }, (_, i) => (
          <KpiCard
            key={i}
            size="compact"
            label="預測誤差"
            value={big ? 1234.5 : 0.4}
            decimals={1}
            unit="°C"
            target="目標 0.5 °C 以下"
            verdict={big ? { tone: 'danger', text: '偏差變大，需要校正' } : undefined}
          />
        ))}
        clock={replay ? '16:24 回放中' : '即時'}
        main={<div>主視覺</div>}
      />
    </div>
  );
}

test('fixedTop: nothing in the top bar moves when the figures, the state and the clock change', async () => {
  await page.viewport(1440, 900);
  const { container, rerender } = render(<Bar />);
  const boxes = () =>
    ['.ui-kpi', '.ui-console-clock', '.ui-console-end .ui-iconbtn', '.ui-console-top'].flatMap((q) =>
      [...container.querySelectorAll(q)].map((e) => {
        const r = e.getBoundingClientRect();
        return [r.left, r.width, r.height].map(Math.round).join(' ');
      }),
    );
  await expect.poll(() => container.querySelector('.ui-console-top')?.classList.contains('is-fixed')).toBe(true);
  const before = boxes();
  expect(container.querySelector('.ui-kpi')?.getBoundingClientRect().width).toBeCloseTo(160, 0);
  rerender(<Bar big replay />);
  expect(boxes()).toEqual(before);
  await page.viewport(1280, 800);
});

test('fixedTop: a long title is cut and the bar stays on one line inside the layout, also with more KPIs than fit', async () => {
  for (const w of [1100, 1280, 1920]) {
    await page.viewport(w, 800);
    const { container, unmount } = render(<Bar title={'北區第三資料中心與測試機房的即時設施監控畫面'.repeat(3)} n={6} />);
    const top = container.querySelector('.ui-console-top') as HTMLElement;
    await expect.poll(() => top.querySelector('h1')?.getAttribute('tabindex')).toBe('0');
    const box = top.getBoundingClientRect();
    expect(top.scrollWidth).toBeLessThanOrEqual(top.clientWidth);
    for (const e of top.querySelectorAll('.ui-kpi, .ui-console-clock, .ui-iconbtn')) {
      const r = e.getBoundingClientRect();
      expect(r.right).toBeLessThanOrEqual(box.right);
      expect(r.top).toBeGreaterThanOrEqual(box.top - 1);
      expect(r.bottom).toBeLessThanOrEqual(box.bottom + 1);
    }
    expect((top.querySelector('h1') as HTMLElement).clientWidth).toBeGreaterThan(30);
    unmount();
  }
  await page.viewport(1280, 800);
});

test('a title longer than a phone is cut, not wider than the page', async () => {
  await page.viewport(390, 844);
  const { container } = render(<Bar title={'北區第三資料中心與測試機房的即時設施監控畫面'.repeat(2)} />);
  await expect.poll(() => container.querySelector('.is-stacked')).not.toBeNull();
  const top = container.querySelector('.ui-console-top') as HTMLElement;
  expect(top.scrollWidth).toBeLessThanOrEqual(top.clientWidth);
  await page.viewport(1280, 800);
});

test('a very long status wraps inside the top bar, side by side and stacked', async () => {
  const text = '冷卻水塔 2 號風扇轉速低於設定值，已自動切換備援風扇，請於今天 18:00 前到場確認並回報處理結果給值班人員與設備廠商';
  for (const width of [1280, 700, 390]) {
    await page.viewport(width, 800);
    const { container, unmount } = render(<ConsoleLayout title="機房" status={text} main={<div />} side={<div />} />);
    const bar = (container.querySelector('.ui-console-top') as HTMLElement).getBoundingClientRect();
    const box = (container.querySelector('.ui-console-status') as HTMLElement).getBoundingClientRect();
    expect(box.left, `${width}`).toBeGreaterThanOrEqual(bar.left);
    expect(box.right, `${width}`).toBeLessThanOrEqual(bar.right);
    expect(box.bottom, `${width}`).toBeLessThanOrEqual(bar.bottom + 1);
    unmount();
  }
  await page.viewport(1280, 800);
});

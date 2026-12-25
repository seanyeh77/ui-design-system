import { expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render, screen } from '@testing-library/react';
import { ConsoleLayout, KpiCard } from '../../index';

test('compact: 22 px, no sparkline; the verdict replaces the target line only when it is not success', () => {
  const { container, rerender } = render(
    <KpiCard
      size="compact"
      label="預測誤差"
      value={0.4}
      decimals={1}
      unit="°C"
      verdict={{ tone: 'success', text: '預測準確' }}
      target="目標 ≤ 0.5 °C"
      spark={[1, 2, 3]}
    />,
  );
  expect(getComputedStyle(container.querySelector('.ui-kpi-value') as HTMLElement).fontSize).toBe('22px');
  expect(container.querySelector('.ui-kpi-spark')).toBeNull();
  const line = () => container.querySelector('.ui-kpi-target') as HTMLElement;
  expect(line().textContent).toBe('預測準確，目標 ≤ 0.5\u00a0°C');
  expect(line().classList.contains('ui-kpi-verdict')).toBe(false);
  rerender(
    <KpiCard size="compact" label="預測誤差" value={0.9} decimals={1} unit="°C" verdict={{ tone: 'warning', text: '偏差變大' }} target="目標 ≤ 0.5 °C" />,
  );
  expect(line().textContent).toBe('偏差變大（目標 ≤ 0.5\u00a0°C）');
  expect(line().classList.contains('is-warning')).toBe(true);
});

test('萬 and 億 in an abbreviated figure are in the text font, the digits in Geist Mono', () => {
  const { container } = render(<KpiCard label="營收" value={12840000} format="money" />);
  const cjk = container.querySelector('.ui-kpi-sizer .ui-kpi-cjk') as HTMLElement;
  expect(cjk.textContent).toBe('萬');
  expect(getComputedStyle(cjk).fontFamily).not.toMatch(/Geist Mono/);
});

test('screen readers get the final figure as text and whether the change is good; 萬 is drawn like a unit; delta follows decimals', () => {
  const { container, rerender } = render(<KpiCard label="營收" value={12840000} unit="元" delta={8.2} />);
  const value = container.querySelector('.ui-kpi-value') as HTMLElement;
  expect(value.getAttribute('aria-label')).toBeNull();
  expect((value.querySelector('.ui-visually-hidden') as HTMLElement).textContent).toBe('1,284\u00a0萬 元');
  expect(value.querySelector('.ui-kpi-num')?.getAttribute('aria-hidden')).toBe('true');
  // The caret is an icon before the figure, not a character in the text.
  expect(container.querySelector('.ui-kpi-change')?.textContent).toBe(' 8.2%');
  const upCaret = container.querySelector('.ui-kpi-change svg.ui-glyph-trend')?.innerHTML;
  expect(upCaret).toBeTruthy();
  expect(container.querySelector('.ui-kpi-note')?.textContent).toBe('較上週（改善）');
  const cjk = container.querySelector('.ui-kpi-sizer .ui-kpi-cjk') as HTMLElement;
  const unit = container.querySelector('.ui-kpi-unit') as HTMLElement;
  expect(getComputedStyle(cjk).fontSize).toBe(getComputedStyle(unit).fontSize);
  rerender(<KpiCard label="錯誤率" value={0.42} unit="%" decimals={1} delta={0.4} deltaUnit="pt" direction="down" />);
  expect(container.querySelector('.ui-kpi-change')?.textContent).toBe(' 0.4 個百分點');
  expect(container.querySelector('.ui-kpi-change svg.ui-glyph-trend')?.innerHTML).toBe(upCaret);
  expect(container.querySelector('.ui-kpi-note')?.textContent).toBe('較上週（變差）');
});

test('direction: down makes a drop good and a rise bad; good overrides it; no change is neither', () => {
  const { container, rerender } = render(<KpiCard label="回應時間" value={184} unit="ms" delta={-12.5} direction="down" compareLabel="較昨天" />);
  const change = () => container.querySelector('.ui-kpi-change') as HTMLElement;
  const note = () => (container.querySelector('.ui-kpi-note') as HTMLElement).textContent;
  expect(change().textContent).toBe(' 12.5%');
  const downCaret = change().querySelector('svg.ui-glyph-trend')?.innerHTML;
  expect(downCaret).toBeTruthy();
  expect(change().classList.contains('is-good')).toBe(true);
  expect(note()).toBe('較昨天（改善）');
  rerender(<KpiCard label="回應時間" value={184} unit="ms" delta={6} direction="down" />);
  expect(change().classList.contains('is-bad')).toBe(true);
  expect(change().querySelector('svg.ui-glyph-trend')?.innerHTML).not.toBe(downCaret);
  expect(note()).toBe('較上週（變差）');
  rerender(<KpiCard label="營收" value={100} delta={-3} />);
  expect(note()).toBe('較上週（變差）');
  rerender(<KpiCard label="營收" value={100} delta={-3} good />);
  expect(note()).toBe('較上週（改善）');
  rerender(<KpiCard label="營收" value={100} delta={0} />);
  expect(change().textContent).toBe('0.0%');
  expect(change().querySelector('svg.ui-glyph-trend')).toBeNull();
  expect(change().classList.contains('is-flat')).toBe(true);
  expect(note()).toBe('較上週');
});

test('hero: a 49 px number, spark as an 80 px area chart across the card with an end dot; no chart without spark', () => {
  const { container, rerender } = render(
    <div style={{ width: 600 }}>
      <KpiCard size="hero" label="本月營收" value={1284000} format="money" delta={8.2} spark={[1, 3, 2, 5]} />
    </div>,
  );
  expect(getComputedStyle(container.querySelector('.ui-kpi-value') as HTMLElement).fontSize).toBe('49px');
  const area = container.querySelector('.ui-kpi-area') as HTMLElement;
  expect(area.getBoundingClientRect().height).toBe(80);
  const card = container.querySelector('.ui-kpi') as HTMLElement;
  const pad = parseFloat(getComputedStyle(card).paddingLeft) * 2;
  expect(area.getBoundingClientRect().width).toBe(card.getBoundingClientRect().width - pad);
  expect(container.querySelector('.ui-kpi-spark')).toBeNull();
  // The chart under the change line.
  const delta = container.querySelector('.ui-kpi-delta') as HTMLElement;
  expect(area.getBoundingClientRect().top).toBeGreaterThan(delta.getBoundingClientRect().bottom);
  // The last value is the top of the range: the dot sits on the top of the line.
  const dot = container.querySelector('.ui-kpi-area-dot') as HTMLElement;
  expect(dot.style.top).toBe('5%');
  rerender(
    <div style={{ width: 600 }}>
      <KpiCard size="hero" label="本月營收" value={1284000} format="money" />
    </div>,
  );
  expect(container.querySelector('.ui-kpi-area')).toBeNull();
});

test('hero: the number shrinks in a narrow card, down to 14 px', () => {
  const { container } = render(
    <div style={{ width: 140 }}>
      <KpiCard size="hero" label="營收" value={128456789012} format="money" compact={false} />
    </div>,
  );
  expect(getComputedStyle(container.querySelector('.ui-kpi-value') as HTMLElement).fontSize).toBe('14px');
});

test('hero: two columns of a wide Grid; its own row when the Grid is narrower than 760 px', async () => {
  const { Grid } = await import('../../index');
  const { page } = await import('vitest/browser');
  await page.viewport(1400, 800);
  const grid = (w: number) => (
    <div style={{ width: w }}>
      <Grid columns={4}>
        <KpiCard size="hero" label="營收" value={100} spark={[1, 2]} />
        <KpiCard label="訂單" value={3} />
        <KpiCard label="退貨" value={1} />
      </Grid>
    </div>
  );
  const { container, rerender } = render(grid(1400));
  const cards = () => [...container.querySelectorAll('.ui-kpi')].map((c) => c.getBoundingClientRect());
  let [hero, a] = cards();
  const b = cards()[2];
  expect(Math.round(hero.top)).toBe(Math.round(a.top));
  expect(Math.round(a.top)).toBe(Math.round(b.top));
  expect(hero.width).toBeGreaterThan(a.width * 2);
  rerender(grid(700));
  [hero, a] = cards();
  expect(a.top).toBeGreaterThanOrEqual(hero.bottom);
  expect(Math.round(hero.width)).toBe(700);
  await page.viewport(1280, 800);
});

test('the figure counts up once: a later value is shown at once, never from 0 again', async () => {
  const { container, rerender } = render(<KpiCard size="compact" label="溫度" value={24.1} decimals={1} />);
  const live = () => container.querySelector('.ui-kpi-live')?.textContent;
  await vi.waitFor(() => expect(live()).toBe('24.1'), { timeout: 3000 });
  const seen = new Set<string | undefined>();
  rerender(<KpiCard size="compact" label="溫度" value={24.3} decimals={1} />);
  for (let i = 0; i < 12; i++) {
    seen.add(live());
    await new Promise((r) => requestAnimationFrame(r));
  }
  expect([...seen]).toEqual(['24.3']);
});

test('onClick: a button over the card and no further, named by actionLabel; the figure stays text beside it', async () => {
  const onClick = vi.fn();
  const { container, rerender } = render(
    <KpiCard size="compact" label="平均溫度" value={24.3} decimals={1} unit="°C" onClick={onClick} actionLabel="查看平均溫度的詳細分析" />,
  );
  const button = screen.getByRole('button', { name: '查看平均溫度的詳細分析' });
  button.click();
  button.focus();
  await userEvent.keyboard('{Enter}');
  expect(onClick).toHaveBeenCalledTimes(2);
  const card = (container.querySelector('.ui-kpi') as HTMLElement).getBoundingClientRect();
  const hit = button.getBoundingClientRect();
  expect([hit.left, hit.top, hit.right, hit.bottom]).toEqual([card.left, card.top, card.right, card.bottom]);
  expect(getComputedStyle(button, '::after').content).toBe('none');
  expect(container.querySelector('.ui-kpi-value')?.textContent).toContain('24.3');
  expect(container.querySelector('.ui-kpi-go')).not.toBeNull();
  rerender(<KpiCard size="compact" label="平均溫度" value={24.3} onClick={onClick} />);
  expect(screen.getByRole('button', { name: '查看平均溫度的詳細資料' })).toBeTruthy();
  rerender(<KpiCard size="compact" label="平均溫度" value={24.3} />);
  expect(screen.queryByRole('button')).toBeNull();
  expect(container.querySelector('.ui-kpi-go')).toBeNull();
});

test('in ConsoleLayout, wide or stacked, the click areas of two KPIs never overlap', async () => {
  for (const mode of ['console', 'stacked'] as const) {
    for (const width of [1200, 390]) {
      const { unmount } = render(
        <div style={{ width, height: 700 }}>
          <ConsoleLayout
            title="監控"
            mode={mode}
            kpis={['平均溫度', '預測誤差', '總用電'].map((l) => (
              <KpiCard key={l} size="compact" label={l} value={1} target="目標" onClick={() => {}} />
            ))}
            main={<div />}
          />
        </div>,
      );
      const r = screen.getAllByRole('button', { name: /^查看/ }).map((b) => b.getBoundingClientRect());
      for (const [i, a] of r.entries())
        for (const b of r.slice(i + 1))
          expect(
            Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5,
            `${mode} ${width}`,
          ).toBe(false);
      unmount();
    }
  }
});

test('no value (null, undefined, NaN): 「-」 read as 無資料, no unit or change; target and onClick stay; 0 is a value', async () => {
  const onClick = vi.fn();
  const card = (value: number | null | undefined) => (
    <KpiCard size="compact" label="平均溫度" value={value} decimals={1} unit="°C" delta={3} target="目標 25 以下" onClick={onClick} />
  );
  const { container, rerender } = render(card(null));
  const text = (sel: string) => container.querySelector(sel)?.textContent;
  for (const v of [null, undefined, NaN]) {
    rerender(card(v));
    expect(text('.ui-kpi-value .ui-visually-hidden')).toBe('無資料');
    expect(text('.ui-kpi-live')).toBe('-');
    expect(text('.ui-kpi-sizer')).toBe('-');
    expect(container.querySelector('.ui-kpi-unit')).toBeNull();
    expect(container.querySelector('.ui-kpi-delta')).toBeNull();
    expect(text('.ui-kpi-target')).toBe('目標 25\u00a0以下');
  }
  await userEvent.click(screen.getByRole('button', { name: '查看平均溫度的詳細資料' }));
  expect(onClick).toHaveBeenCalledTimes(1);
  rerender(card(0));
  expect(text('.ui-kpi-value .ui-visually-hidden')).toBe('0.0 °C');
  expect(container.querySelector('.ui-kpi-delta')).not.toBeNull();
});

test('sign="market": + or −, an arrow and the market color on the figure and its change; read as a word', () => {
  const { container } = render(
    <>
      <KpiCard label="賺" value={41000} format="money" compact={false} sign="market" delta={5.9} compareLabel="報酬率" />
      <KpiCard label="賠" value={-1284000} format="money" sign="market" delta={-3.2} compareLabel="報酬率" />
      <KpiCard label="平" value={0.3} format="money" sign="market" delta={0.04} compareLabel="報酬率" />
      <span id="up" style={{ color: 'var(--market-up)' }} />
      <span id="down" style={{ color: 'var(--market-down)' }} />
    </>,
  );
  const cards = [...container.querySelectorAll<HTMLElement>('.ui-kpi')];
  const q = (i: number, s: string) => cards[i].querySelector<HTMLElement>(s) as HTMLElement;
  const color = (el: Element) => getComputedStyle(el).color;
  const text = (i: number, s: string) => q(i, s).textContent?.replace(/\u00a0/g, ' ');
  expect([0, 1, 2].map((i) => text(i, '.ui-kpi-sizer'))).toEqual(['+NT$ 41,000', '−NT$ 128.4萬', 'NT$ 0']);
  expect([0, 1, 2].map((i) => !!q(i, '.ui-kpi-sizer .ui-kpi-arrow'))).toEqual([true, true, false]);
  expect(color(q(0, '.ui-kpi-value'))).toBe(color(container.querySelector('#up') as Element));
  expect(color(q(1, '.ui-kpi-value'))).toBe(color(container.querySelector('#down') as Element));
  expect(text(0, '.ui-kpi-value .ui-visually-hidden')).toBe('上漲 NT$ 41,000');
  expect(text(1, '.ui-kpi-value .ui-visually-hidden')).toBe('下跌 NT$ 128.4 萬');
  expect(text(2, '.ui-kpi-value .ui-visually-hidden')).toBe('持平 NT$ 0');
  expect([0, 1, 2].map((i) => q(i, '.ui-kpi-change [aria-hidden]:not(svg)')?.textContent ?? '')).toEqual(['+', '−', '']);
  expect([0, 1, 2].map((i) => text(i, '.ui-kpi-note'))).toEqual(['報酬率', '報酬率', '報酬率']);
  expect(q(0, '.ui-kpi-change').className).toContain('is-rise');
  expect(q(2, '.ui-kpi-change').className).toContain('is-flat');
});

test('sign="money": + or − in the income or expense color, no arrow; no value stays a muted 「-」', () => {
  const { container } = render(
    <>
      <KpiCard label="結餘" value={-2340} format="money" sign="money" />
      <KpiCard label="沒有" value={null} format="money" sign="money" />
      <span id="out" style={{ color: 'var(--expense)' }} />
    </>,
  );
  const [out, none] = [...container.querySelectorAll<HTMLElement>('.ui-kpi-value')];
  expect(out.querySelector('.ui-kpi-sizer')?.textContent).toBe('−NT$\u00a02,340');
  expect(out.querySelector('.ui-kpi-arrow')).toBeNull();
  expect(getComputedStyle(out).color).toBe(getComputedStyle(container.querySelector('#out') as Element).color);
  expect(none.querySelector('.ui-kpi-sizer')?.textContent).toBe('-');
});

test('a label too long for the card: one line with 「…」, the figures level, the arrow whole; the full name on hover', async () => {
  const long = '預測誤差（IT 機房）';
  const { container } = render(
    <div style={{ display: 'grid', gridTemplateColumns: '125px 125px 125px 400px', gap: 8, alignItems: 'start' }}>
      <KpiCard size="compact" label="溫度" value={24} onClick={() => {}} />
      <KpiCard size="compact" label={long} value={0.4} decimals={1} onClick={() => {}} />
      <KpiCard size="compact" label={long} value={0.4} decimals={1} />
      <KpiCard size="compact" label={long} value={0.4} decimals={1} onClick={() => {}} />
    </div>,
  );
  const cards = [...container.querySelectorAll<HTMLElement>('.ui-kpi')];
  const name = (i: number) => cards[i].querySelector('.ui-kpi-name') as HTMLElement;
  const tops = cards.map((c) => (c.querySelector('.ui-kpi-value') as HTMLElement).getBoundingClientRect().top);
  expect(new Set(tops.map(Math.round)).size).toBe(1);
  expect(cards.map((_, i) => name(i).scrollWidth > name(i).clientWidth)).toEqual([false, true, true, false]);
  // The whole text stays in the page for screen readers.
  expect(name(1).textContent).toBe(long);
  const go = (cards[1].querySelector('.ui-kpi-go') as SVGElement).getBoundingClientRect();
  expect(go.width).toBe(14);
  expect(go.right).toBeLessThanOrEqual(cards[1].getBoundingClientRect().right - 14 + 0.5);
  const tip = () => document.querySelector('.ui-tooltip')?.textContent ?? null;
  // Over the card's button, and on a label that has no button (Tab reaches it).
  await userEvent.hover(cards[1].querySelector('button') as Element);
  await expect.poll(tip).toBe(long);
  await userEvent.unhover(cards[1].querySelector('button') as Element);
  await expect.poll(tip).toBeNull();
  (cards[1].querySelector('button') as HTMLElement).focus();
  await userEvent.tab();
  expect(document.activeElement).toBe(name(2));
  await expect.poll(tip).toBe(long);
  name(2).blur();
  await expect.poll(tip).toBeNull();
  // One that fits has neither.
  await userEvent.hover(cards[3].querySelector('button') as Element);
  await new Promise((r) => setTimeout(r, 200));
  expect(tip()).toBeNull();
  expect(name(3).tabIndex).toBe(-1);
});

test('in the top bar of ConsoleLayout a KPI is at least as wide as its whole label', () => {
  const { container } = render(
    <div className="ui-console-kpis" style={{ display: 'flex', width: 200 }}>
      <KpiCard size="compact" label="預測誤差（IT 機房）" value={0.4} decimals={1} onClick={() => {}} />
      <KpiCard size="compact" label="溫度" value={24} />
    </div>,
  );
  const name = container.querySelector('.ui-kpi-name') as HTMLElement;
  expect(name.scrollWidth).toBeLessThanOrEqual(name.clientWidth);
});

test('a figure made smaller to fit keeps the baseline and the height of its line, so a row stays level', () => {
  const { container } = render(
    <div style={{ display: 'grid', gridTemplateColumns: '170px 170px', gap: 8 }}>
      <KpiCard label="營收" value={1284000} format="money" delta={3} />
      <KpiCard label="回應時間" value={318} unit="ms" delta={3} />
    </div>,
  );
  const [a, b] = [...container.querySelectorAll<HTMLElement>('.ui-kpi-value')];
  expect(parseFloat(getComputedStyle(a).fontSize)).toBeLessThan(parseFloat(getComputedStyle(b).fontSize));
  // An empty inline-block stands on the baseline of the text it is put in.
  const baseline = (el: Element | null) => {
    const mark = document.createElement('i');
    mark.style.display = 'inline-block';
    el?.append(mark);
    const y = mark.getBoundingClientRect().bottom;
    mark.remove();
    return y;
  };
  const base = baseline(b.querySelector('.ui-kpi-sizer'));
  expect(baseline(a.querySelector('.ui-kpi-sizer'))).toBeCloseTo(base, 0);
  expect(baseline(a.querySelector('.ui-kpi-sizer .ui-kpi-cjk'))).toBeCloseTo(base, 0);
  expect(baseline(b.querySelector('.ui-kpi-unit'))).toBeCloseTo(base, 0);
  const [x, y] = [...container.querySelectorAll('.ui-kpi-delta')].map((e) => e.getBoundingClientRect().top);
  expect(x).toBeCloseTo(y, 0);
});

test('a tap on a cut-off label shows the whole name, a tap elsewhere closes it', async () => {
  const label = '過去七天的錯誤率（正式環境）';
  const { container } = render(
    <div style={{ width: 150 }}>
      <KpiCard label={label} value={0.4} unit="%" />
    </div>,
  );
  const name = container.querySelector('.ui-kpi-name');
  await expect.poll(() => name?.getAttribute('tabindex')).toBe('0');
  const tap = (el: Element | null) => {
    for (const type of ['pointerdown', 'pointerup', 'click']) el?.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch' }));
  };
  tap(name);
  // The browser's own mouse events after a tap.
  name?.dispatchEvent(new MouseEvent('mouseleave'));
  await new Promise((r) => setTimeout(r, 300));
  await expect.poll(() => document.querySelector('.ui-tooltip')?.textContent).toBe(label);
  tap(document.body);
  await expect.poll(() => document.querySelector('.ui-tooltip')).toBeNull();
});

test('a figure too long for a narrow card gets smaller, then 「…」 with the whole figure in a Tooltip, never cut in half', async () => {
  const value = (width: number) => {
    const { container } = render(
      <div style={{ width }}>
        <KpiCard label="營收" value={12840000} format="money" sign="market" />
      </div>,
    );
    return container.querySelector('.ui-kpi-value') as HTMLElement;
  };
  const small = value(150);
  expect(parseFloat(getComputedStyle(small).fontSize)).toBeLessThan(20);
  expect(small.classList.contains('is-cut')).toBe(false);
  expect(small.scrollWidth).toBeLessThanOrEqual(small.clientWidth);
  const none = value(90);
  expect(none.classList.contains('is-cut')).toBe(true);
  expect(getComputedStyle(none.querySelector('.ui-kpi-num') as Element).visibility).toBe('hidden');
  none.dispatchEvent(new PointerEvent('click', { bubbles: true, pointerType: 'touch' }));
  await expect.poll(() => document.querySelector('.ui-tooltip')?.textContent?.replace(/\s/g, ' ')).toBe('+NT$ 1,284 萬');
});

import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium, type Browser } from 'playwright';
import { measure, type Findings } from './measure.ts';

// measure() runs inside a real page; these fixtures are plain HTML with the class names the checks look for.
let browser: Browser | undefined;
let skip: string | false = false;

before(async () => {
  try {
    browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  } catch {
    skip = 'no Chromium (set CHROMIUM_PATH)';
  }
});
after(() => browser?.close());

async function run(body: string, width = 1280): Promise<Findings> {
  if (!browser) throw new Error('no browser');
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  try {
    await page.setContent(`<!doctype html><meta charset="utf-8"><body style="margin:0;font:16px sans-serif">${body}</body>`);
    return await page.evaluate(measure);
  } finally {
    await page.close();
  }
}

const btn = (label: string, h: number) => `<button style="height:${h}px;padding:0 12px">${label}</button>`;

test('toolbar row with controls of different heights fails', async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(`<div class="ui-dt-actions" style="display:flex;gap:8px">${btn('篩選', 40)}${btn('排序', 40)}${btn('欄位', 32)}</div>`);
  assert.equal(res.mixed.length, 1);
  assert.match(res.mixed[0], /欄位/);
  assert.match(res.mixed[0], /32 px/);
});

test('toolbar row with one height passes, and a search field counts as one control', async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(
    `<div class="ui-dt-tools" style="display:flex;gap:8px;align-items:center">
      <div class="ui-searchfield" style="height:40px;display:flex;align-items:center"><input style="height:24px"><button style="height:24px">清除</button></div>
      <div class="ui-dt-actions" style="display:flex;gap:8px">${btn('篩選', 40)}${btn('排序', 40)}</div>
    </div>`,
  );
  assert.deepEqual(res.mixed, []);
});

test('a tab list counts as one control: 32 px tabs in a 40 px segmented control pass, a 32 px list fails', async (t) => {
  if (skip) return t.skip(skip);
  const tabs = (h: number) =>
    `<div role="tablist" style="height:${h}px;padding:4px;box-sizing:border-box;display:flex"><button role="tab" style="height:32px">全部 4</button><button role="tab" style="height:32px">失敗 1</button></div>`;
  const ok = await run(`<div class="ui-dt-tools" style="display:flex;gap:8px;align-items:center">${tabs(40)}${btn('排序', 40)}</div>`);
  assert.deepEqual(ok.mixed, []);
  const bad = await run(`<div class="ui-dt-tools" style="display:flex;gap:8px;align-items:center">${tabs(32)}${btn('排序', 40)}</div>`);
  assert.equal(bad.mixed.length, 1);
});

test('controls that wrapped onto another line are not compared', async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(`<div role="toolbar" style="display:flex;flex-direction:column">${btn('篩選', 40)}${btn('欄位', 32)}</div>`);
  assert.deepEqual(res.mixed, []);
});

test('a status badge with a shadow in a table row or card fails; a flat one passes', async (t) => {
  if (skip) return t.skip(skip);
  const raised = '<span class="ui-badge" style="box-shadow:0 1px 2px rgba(0,0,0,.3)">失敗</span>';
  const flat = '<span class="ui-badge">完成</span>';
  const res = await run(
    `<div class="ui-dt-body"><div class="ui-dt-row">${raised}${flat}</div></div>
     <section class="ui-card">${raised}</section>
     <div>${raised}</div>`,
  );
  assert.equal(res.raised.length, 2);
  for (const r of res.raised) assert.match(r, /失敗/);
});

// The system's CSS sits in @layer ui; a page's unlayered reset on element selectors beats it.
const system = `<style>@layer ui.components { .ui-btn { padding: 0 var(--pad, 16px); margin: 0; border: 1px solid rgb(9, 9, 9); background: rgb(1, 2, 3); color: rgb(255, 255, 255); } .ui-card .ui-title { font-size: 20px; } }</style>`;
const ui = '<button class="ui-btn">儲存</button><div class="ui-card"><h2 class="ui-title">標題</h2></div>';

test('an unlayered reset on element selectors that overrides a component fails', async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(`${system}<style>* { margin: 0; padding: 0; border: 0; } button { background: none; } h2 { font-size: 1em; }</style>${ui}`);
  assert.equal(res.unlayered.length, 3);
  assert.match(res.unlayered[0], /^\* \{ padding-top/);
  assert.match(res.unlayered[0], /\.ui-btn/);
  assert.match(res.unlayered[1], /^button \{ background-[a-z]+, background-[a-z]+ \} in a <style> element overrides \.ui-btn$/);
  assert.match(res.unlayered[2], /^h2 \{ font-size \} in a <style> element overrides \.ui-card \.ui-title/);
});

test('the same reset in @layer base, a rule on a class, an equal value or a plain element passes', async (t) => {
  if (skip) return t.skip(skip);
  const layered = await run(`${system}<style>@layer base { * { margin: 0; padding: 0; border: 0; } button { background: none; } }</style>${ui}`);
  assert.deepEqual(layered.unlayered, []);
  const own = await run(
    `${system}<style>.toolbar .ui-btn, :where(button) { background: none; } button { margin: 0; color: rgb(255, 255, 255); }</style>${ui}<p>text</p>`,
  );
  assert.deepEqual(own.unlayered, []);
  const plain = await run(`${system}<style>p, a { margin: 0; color: red; }</style><p>text</p>`);
  assert.deepEqual(plain.unlayered, []);
});

const long = 'Routing between autonomous systems with BGP and the router requirements';

test('a wrapped heading in Markdown content passes; a wrapped interface heading still fails', async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(
    `<div class="ui-md" style="width:200px"><h4 class="ui-md-h">${long}</h4></div>
     <section class="ui-card" style="width:200px"><h2 class="ui-card-title">${long}</h2></section>`,
    390,
  );
  assert.equal(res.wrapped.length, 1);
  assert.match(res.wrapped[0], /^h2/);
});

test('a list item that is one link passes when the link fills a 48 px row, and fails at text height', async (t) => {
  if (skip) return t.skip(skip);
  const row = (h: string) =>
    `<ul class="ui-md"><li class="ui-md-rowitem"><a class="ui-md-link is-row" href="#rfc1812" style="display:flex;align-items:center;min-height:${h}">RFC 1812: IPv4 router requirements</a></li></ul>`;
  const tall = await run(row('48px'), 390);
  assert.deepEqual(tall.small, []);
  assert.deepEqual(tall.inline, []);
  const short = await run(row('0'), 390);
  assert.equal(short.small.length, 1);
  assert.match(short.small[0], /RFC 1812/);
});

test('a 40 px text field passes as a touch target; a shorter one and a 40 px button without a hit area fail', async (t) => {
  if (skip) return t.skip(skip);
  const field = (h: number, type = 'text') =>
    `<input type="${type}" aria-label="名稱" style="box-sizing:border-box;width:200px;height:${h}px;margin:20px;display:block">`;
  assert.deepEqual((await run(field(40) + field(40, 'search'), 390)).small, []);
  assert.equal((await run(field(32), 390)).small.length, 1);
  assert.equal((await run('<button style="width:200px;height:40px;margin:20px">儲存</button>', 390)).small.length, 1);
});

test('a one-line code block and a scrolling table frame are content, not touch targets', async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(
    `<div class="ui-cv"><pre class="ui-cv-body" tabindex="0" style="margin:0;overflow-y:auto;overflow-x:hidden;line-height:20px">make test</pre></div>
     <div class="ui-md-table-wrap" tabindex="0" role="region" aria-label="測資" style="overflow-x:auto;height:40px">表格</div>`,
    390,
  );
  assert.deepEqual(res.small, []);
  // A focusable element that does not scroll, or a control that scrolls, is still a target.
  const still = await run(
    `<div tabindex="0" style="height:20px">一列</div><div role="slider" tabindex="0" aria-valuenow="1" style="overflow:auto;height:20px">1</div>`,
    390,
  );
  assert.equal(still.small.length, 2);
});

test('the viewport meta is reported as there or missing', async (t) => {
  if (skip) return t.skip(skip);
  assert.equal((await run('<p>text</p>', 390)).viewportMeta, false);
  assert.equal((await run('<meta name="viewport" content="width=device-width, initial-scale=1"><p>text</p>', 390)).viewportMeta, true);
});

test('a row link is not a small target when its whole row opens it', async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(
    `<table><tbody><tr class="ui-dt-row" style="cursor:pointer;height:52px"><td><a class="ui-dt-rowlink" href="#a">api-gateway</a></td></tr></tbody></table>
     <div class="ui-card" style="cursor:pointer;height:120px"><a href="#b">專案 A</a></div>`,
    390,
  );
  assert.deepEqual(res.small, []);
  assert.equal(res.inline.length, 2);
  // A link in a row that does nothing on its own is still a small target.
  const alone = await run(`<ul><li style="height:52px"><a href="#c" style="display:inline-block;height:20px">文件</a></li></ul>`, 390);
  assert.equal(alone.small.length, 1);
});

test('interface text cut off without a tooltip or title fails; with one it passes; Markdown content is left out', async (t) => {
  if (skip) return t.skip(skip);
  const box = 'style="width:80px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;display:block"';
  const res = await run(
    `<button class="ui-btn" ${box}>部署全部的服務到正式環境</button>
     <button class="ui-btn" ${box} title="部署全部的服務到正式環境">部署全部的服務到正式環境</button>
     <span data-ui-tip="t1"><h3 ${box}>每個節點的平均使用率與峰值</h3></span>
     <div class="ui-md"><h3 ${box}>每個節點的平均使用率與峰值</h3></div>
     <h2 class="ui-card-title" style="width:400px;overflow:hidden">短標題</h2>`,
  );
  assert.equal(res.truncated.length, 1);
  assert.match(res.truncated[0], /button\.ui-btn/);
});

test('text past the edge of its card fails; text in a scroll box inside the card passes', async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(
    `<div class="ui-card" style="width:200px;height:120px;position:relative;margin:40px">
       <svg width="200" height="120" style="overflow:visible"><text x="-30" y="60">2026-11</text></svg>
     </div>
     <div class="ui-card" style="width:200px;margin:40px"><div style="overflow-x:auto"><div style="width:600px">很長很長的表格列 ${'資料 '.repeat(30)}</div></div></div>`,
  );
  assert.equal(res.outside.length, 1);
  assert.match(res.outside[0], /2026-11/);
});

test('targets under 24 px fail next to another target and pass with room around them (WCAG 2.5.8)', async (t) => {
  if (skip) return t.skip(skip);
  const b = (x: number) => `<button style="position:absolute;left:${x}px;top:20px;width:16px;height:16px;padding:0;border:0" aria-label="b${x}"></button>`;
  const crowded = await run(b(10) + b(30));
  assert.equal(crowded.small24.length, 2);
  const spaced = await run(b(10) + b(60));
  assert.deepEqual(spaced.small24, []);
  const big = await run(`<button style="width:24px;height:24px" aria-label="a"></button><button style="width:24px;height:24px" aria-label="b"></button>`);
  assert.deepEqual(big.small24, []);
});

test('a link cut off by its cell is no neighbor where it runs on under the next cell (WCAG 2.5.8)', async (t) => {
  if (skip) return t.skip(skip);
  // Two cells of 120 px: a 300 px link in the first is cut at 120 px; the second holds a 22 px focusable text.
  const row = (clip: string) =>
    `<div style="display:flex;width:240px;line-height:22px">
       <div style="width:120px;${clip}white-space:nowrap"><a href="#a" style="display:inline-block;width:300px">codemap/a.go:1</a></div>
       <span tabindex="0" style="display:block;width:120px">long text</span>
     </div>`;
  const shown = await run(row(''));
  assert.equal(shown.small24.length, 1);
  assert.match(shown.small24[0], /next to a "codemap\/a.go:1"/);
  const cut = await run(row('overflow:hidden;'));
  assert.deepEqual(cut.small24, []);
});

const field = (label: string, control: string) =>
  `<div class="ui-field" style="display:flex;flex-direction:column;gap:6px"><label class="ui-field-label">${label}</label>${control}</div>`;
const input = (h: number) => `<input class="ui-input" style="height:${h}px;box-sizing:border-box">`;

test('fields of one form row with different control heights fail; a TextArea and the next row do not count', async (t) => {
  if (skip) return t.skip(skip);
  const grid = (cells: string) => `<div class="ui-formgrid-in" style="display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start">${cells}</div>`;
  const bad = await run(grid(field('名稱', input(40)) + field('標籤', `<div class="ui-ms" style="height:42px;box-sizing:border-box;border:1px solid"></div>`)));
  assert.equal(bad.formMixed.length, 1);
  assert.match(bad.formMixed[0], /標籤" 42 px/);
  const ok = await run(
    grid(field('名稱', input(40)) + field('Email', input(40)) + field('備註', '<textarea style="height:96px"></textarea>') + field('電話', input(40))),
  );
  assert.deepEqual(ok.formMixed, []);
  const flexRow = await run(`<div style="display:flex;gap:16px">${field('開始', input(40))}${field('結束', input(36))}</div>`);
  assert.equal(flexRow.formMixed.length, 1);
});

test('a centered paragraph of two or more lines is reported; one line, EmptyState and buttons are not', async (t) => {
  if (skip) return t.skip(skip);
  const long = '這是一段很長的說明文字，會在手機寬度上換成好幾行，置中對齊時每一行的起點都不同，很難閱讀。';
  const res = await run(`<p style="text-align:center;width:360px">${long}</p>`, 390);
  assert.equal(res.centered.length, 1);
  const ok = await run(
    `<p style="text-align:center;width:360px">一行就好</p><div class="ui-empty" style="text-align:center"><p style="width:360px">${long}</p></div><button style="text-align:center;width:200px">${long}</button>`,
    390,
  );
  assert.deepEqual(ok.centered, []);
});

test('an AppShell page whose document scrolls is reported', async (t) => {
  if (skip) return t.skip(skip);
  const shell = (pad: number) =>
    `<div style="padding:${pad}px"><div class="ui-shell" style="height:100vh;display:flex"><main style="overflow-y:auto;flex:1"><div style="height:2000px"></div></main></div></div>`;
  assert.match((await run(shell(24))).docScroll, /document \d+ px tall/);
  assert.equal((await run(shell(0))).docScroll, '');
});

test('hand-written buttons, links and text fields are native controls; component ones and Markdown links are not', async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(
    `<button>儲存</button><a href="#x">查看</a><input type="text" aria-label="名稱"><textarea aria-label="備註"></textarea>` +
      `<button class="ui-btn">取消</button><a class="ui-link" href="#y">說明</a><input class="ui-input" aria-label="搜尋">` +
      `<div class="ui-md"><p><a href="#z">文件</a></p></div>`,
  );
  assert.equal(res.native.length, 4);
  assert.match(res.native.join(' '), /Button or IconButton/);
  assert.match(res.native.join(' '), /use Link/);
  assert.match(res.native.join(' '), /use TextField/);
  assert.match(res.native.join(' '), /use TextArea/);
  assert.doesNotMatch(res.native.join(' '), /取消|說明|文件/);
});

test('href on a button that is no link is reported; a link with the look of a button is not', async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(`<button class="ui-btn" href="#a">查看課程</button><a class="ui-btn" href="#b">前往登入</a>`);
  assert.equal(res.native.length, 1);
  assert.match(res.native[0], /查看課程.*opens nothing/);
});

test('a field box counts as the control in a toolbar row', async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(
    `<div class="ui-dt-actions" style="display:flex;gap:8px"><div class="ui-field-box" style="height:48px;display:flex"><input class="ui-input" style="height:30px"></div><button class="ui-btn" style="height:40px">篩選</button></div>`,
  );
  assert.equal(res.mixed.length, 1);
  assert.match(res.mixed[0], /48 px/);
});

test('text cut with an ellipsis inside its card is measured by the part that shows', async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(
    `<div class="ui-card" style="width:200px;margin:40px;padding:8px;box-sizing:border-box">
       <p title="說明" style="margin:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${'很長的專案說明文字 '.repeat(8)}</p>
       <div style="overflow:hidden"><span style="display:block;white-space:nowrap">${'一行不換行的路徑 '.repeat(8)}</span></div>
     </div>`,
  );
  assert.deepEqual(res.outside, []);
});

test('a term in a sentence is exempt from the touch checks, also when the text around it is in other elements', async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(
    `<p style="line-height:22px"><span>登入後伺服器會寫一個</span><button class="ui-term is-word" style="display:inline;padding:0;border:0;font:inherit">cookie</button><span>。</span></p>`,
    390,
  );
  assert.deepEqual(res.small, []);
  assert.deepEqual(res.small24, []);
  assert.equal(res.inline.length, 1);
});

const card = (h = 60) => `<div class="ui-card" style="height:${h}px;background:#eee"></div>`;

test('blocks one under the other at two different distances fail; one distance passes', async (t) => {
  if (skip) return t.skip(skip);
  const mixed = await run(
    `<div style="display:flex;flex-direction:column;gap:32px">${card()}<div style="display:flex;flex-direction:column;gap:16px">${card()}${card()}</div>${card()}</div>`,
  );
  assert.equal(mixed.blockGaps.length, 2);
  assert.match(mixed.blockGaps.join(' '), /32 px/);
  assert.match(mixed.blockGaps.join(' '), /16 px/);
  const even = await run(`<div style="display:flex;flex-direction:column;gap:32px">${card()}${card()}${card()}</div>`);
  assert.deepEqual(even.blockGaps, []);
});

test('block gaps: a heading between two cards, and blocks side by side, do not count', async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(
    `<div style="display:flex;flex-direction:column;gap:32px">${card()}<h2 style="margin:0">最近交易</h2>${card()}</div>` +
      `<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:32px">${card()}${card()}</div>`,
  );
  assert.deepEqual(res.blockGaps, []);
});

test('a tooltip with a shadow inside a card is no nested card; a real card inside a card is', async (t) => {
  if (skip) return t.skip(skip);
  const shadow = 'box-shadow:0 8px 24px rgba(0,0,0,.2)';
  const tip = await run(
    `<section class="ui-card" style="${shadow};padding:16px"><div class="ui-chart-tip" style="${shadow};position:absolute">11/10 完成 4 個</div></section>`,
  );
  assert.deepEqual(tip.nested, []);
  const card = await run(`<section class="ui-card" style="${shadow};padding:16px"><div class="ui-card" style="${shadow}">內層</div></section>`);
  assert.equal(card.nested.length, 1);
});

test("a sticky column's edge shadow inside a card is no nested card", async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(
    `<section class="ui-card" style="box-shadow:0 8px 24px rgba(0,0,0,.2);padding:16px"><div style="box-shadow:6px 0 8px -6px rgba(0,0,0,.3)">隊伍</div></section>`,
  );
  assert.deepEqual(res.nested, []);
});

test('special characters in shown text and names are reported; CJK punctuation, units, the minus sign and code are not', async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(`
    <p>B 區 ⚠ 接近上限</p>
    <p>目標 ≤ 0.5 °C</p>
    <button aria-label="下一頁 ›">x</button>
    <p>溫度 23.1 °C，−0.2 %，佔 3‰（正常），面積 12 m²，€ 12.50，₩ 100,000</p>
    <p>① 取資料 ＝ 5 ＋ 1</p>
    <code>src/…/a.ts → b</code>`);
  assert.equal(res.special.length, 4);
  assert.match(res.special.join(' '), /⚠/);
  assert.match(res.special.join(' '), /≤/);
  assert.match(res.special.join(' '), /›/);
  // Only those three: the flagged character is the one in 「」.
  // One per element: the first special character in it (①, then ＝ ＋ are the same element).
  assert.deepEqual(res.special.map((x) => x.slice(1, 2)).sort(), ['≤', '⚠', '›', '①'].sort());
});

test('content share: a phone page of padded cards is under 50 %, dense sections pass; short pages and previews are not judged', async (t) => {
  if (skip) return t.skip(skip);
  const shell = (inner: string) => `<div class="ui-shell"><main style="padding:16px">${inner}</main></div>`;
  const airy = shell(
    Array.from(
      { length: 9 },
      (_, i) => `<section style="padding:40px 24px;margin-bottom:24px"><div style="font-size:14px;line-height:20px">項目 ${i}</div></section>`,
    ).join(''),
  );
  const low = await run(airy, 390);
  assert.ok(low.contentShare && low.contentShare.pct < 50, `airy page: ${JSON.stringify(low.contentShare)}`);
  assert.ok(low.contentShare.gaps.length > 0);
  const rows = Array.from(
    { length: 24 },
    (_, i) => `<div style="height:40px;display:flex;align-items:center;border-bottom:1px solid #ddd">第 ${i} 列的名稱與數值 1,234</div>`,
  ).join('');
  const dense = await run(shell(rows), 390);
  assert.ok(dense.contentShare && dense.contentShare.pct >= 50, `dense page: ${JSON.stringify(dense.contentShare)}`);
  // The parts of a row as blocks of their own: its lines count across the row, its padding does not.
  const list = (pad: number) =>
    shell(
      Array.from(
        { length: 24 },
        () =>
          `<div role="row" style="padding:${pad}px 0"><div style="display:flex;justify-content:space-between;line-height:24px"><b>帳戶</b><b>1,234</b></div><div style="display:flex;gap:8px;font-size:12px;line-height:20px"><div>存款</div><div>3 小時前</div></div></div>`,
      ).join(''),
    );
  const tight = (await run(list(8), 390)).contentShare;
  assert.ok(tight && tight.pct >= 60, `rows of parts: ${JSON.stringify(tight)}`);
  const loose = (await run(list(32), 390)).contentShare;
  assert.ok(loose && loose.pct < 50, `rows with 32 px above and below: ${JSON.stringify(loose)}`);
  // A tree row with one short name is a control as tall as a touch target: it counts whole.
  const tree = shell(
    `<div role="tree">${Array.from({ length: 24 }, (_, i) => `<div role="treeitem" style="padding:12px 0"><div style="display:flex"><div style="line-height:24px">分類 ${i}</div></div></div>`).join('')}</div>`,
  );
  const names = (await run(tree, 390)).contentShare;
  assert.ok(names && names.pct >= 50, `tree of names: ${JSON.stringify(names)}`);
  // A page whose content stops early, and a component outside a page frame, are not judged.
  assert.equal((await run(shell('<section style="padding:40px">一張卡片</section>'), 390)).contentShare, null);
  assert.equal((await run(airy.replace('ui-shell', 'demo'), 390)).contentShare, null);
});

test('a row of cards that end with buttons at different heights fails; level buttons, and one button inside a list, pass', async (t) => {
  if (skip) return t.skip(skip);
  const row = (texts: number[], foot = false) =>
    `<div class="ui-grid is-3" style="display:grid;grid-template-columns:repeat(3,1fr);gap:24px">${texts
      .map(
        (h) =>
          `<section class="ui-card" style="display:flex;flex-direction:column"><div style="height:${h}px">x</div><div style="${foot ? 'margin-top:auto' : ''}"><button class="ui-btn" style="height:48px">查看課程</button></div></section>`,
      )
      .join('')}</div>`;
  const off = await run(row([58, 29, 29]));
  assert.equal(off.cardButtons.length, 1);
  assert.match(off.cardButtons[0], /29 px apart/);
  assert.deepEqual((await run(row([58, 29, 29], true))).cardButtons, []);
  assert.deepEqual((await run(row([58, 29, 29]).replaceAll('<button', '<ul><li><button').replaceAll('</button>', '</button></li></ul>'))).cardButtons, []);
});

test('a separate line over each figure of a row fails; frames, joined lines, stacked lines and a list without figures pass', async (t) => {
  if (skip) return t.skip(skip);
  const row = (item: string, gap = 24, texts = ['氣溫 24.3 °C', '相對濕度 58 %'], dir = 'row') =>
    `<div style="display:flex;flex-direction:${dir};gap:${gap}px">${texts.map((x) => `<div style="flex:1;${item}">${x}</div>`).join('')}</div>`;
  const top = 'border-top:1px solid #ddd';
  assert.equal((await run(row(top))).brokenLines.length, 1);
  assert.deepEqual((await run(row('border:1px solid #ddd'))).brokenLines, []);
  assert.deepEqual((await run(row(top, 0))).brokenLines, []);
  assert.deepEqual((await run(row(top, 24, undefined, 'column'))).brokenLines, []);
  assert.deepEqual((await run(row('border-top:1px solid transparent'))).brokenLines, []);
  assert.deepEqual((await run(row(top, 24, ['說明', '安裝']))).brokenLines, []);
});

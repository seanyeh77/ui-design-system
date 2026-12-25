import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium, type Browser } from 'playwright';
import { clickSmoke } from './clicks.ts';
import { parkPointer } from './shots.ts';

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

async function run(body: string) {
  if (!browser) throw new Error('no browser');
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const load = () => page.setContent(`<!doctype html><meta charset="utf-8"><body>${body}</body>`);
  try {
    await load();
    return await clickSmoke(page, load);
  } finally {
    await page.close();
  }
}

test('a row with a pointer cursor and no handler is a click with no effect; one that opens something is not', async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(`
    <table><tbody>
      <tr class="ui-dt-row" style="cursor:pointer"><td>活存</td><td>12,000</td></tr>
      <tr class="ui-dt-row" style="cursor:pointer" onclick="document.body.insertAdjacentHTML('beforeend','<div role=dialog style=width:10px;height:10px>x</div>')"><td>信用卡</td><td>3,000</td></tr>
    </tbody></table>`);
  assert.deepEqual(res.dead, ['"活存 12,000" row']);
});

test('buttons: one with no handler is reported, a toggle (aria-pressed) and a content change are not', async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(`
    <button>匯出</button>
    <button aria-pressed="false" onclick="this.setAttribute('aria-pressed', 'true')">釘選</button>
    <button onclick="document.getElementById('n').textContent='2'">加一</button><span id="n">1</span>`);
  assert.deepEqual(res.dead, ['"匯出" button']);
});

test('destructive-looking buttons and links to other pages are not clicked; hover-only style changes do not count', async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(`
    <button>刪除</button>
    <a href="https://example.com/">外部</a>
    <button onmouseenter="this.dataset.hover=''" class="x">說明</button>`);
  assert.deepEqual(res.dead, ['"說明" button']);
});

test('an error thrown by a click is reported with what was clicked', async (t) => {
  if (skip) return t.skip(skip);
  const res = await run(`<button onclick="throw new Error('boom')">同步</button>`);
  assert.equal(res.errors.length, 1);
  assert.match(res.errors[0], /同步.*boom/);
});

test('the pointer waits in the bottom right corner: what is in the top left corner is not hovered', async (t) => {
  if (skip || !browser) return t.skip(skip || 'no browser');
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.setContent(`<!doctype html><body style="margin:0"><nav style="width:63px;height:900px"
    onpointerenter="this.dataset.over='yes'" onpointerleave="this.dataset.over='no'"></nav>`);
  const over = () => page.locator('nav').getAttribute('data-over');
  await page.mouse.move(5, 5);
  assert.equal(await over(), 'yes');
  await parkPointer(page);
  assert.equal(await over(), 'no');
  await page.close();
});

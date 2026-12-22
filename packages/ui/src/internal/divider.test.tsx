import * as React from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { DataTable, LayerGraph, SplitPane, Workbench } from '../index';
import { ColResize } from './tableTools';

// The dividers one can drag: the same gestures, and where they differ, each difference as it is.

beforeEach(async () => {
  localStorage.clear();
  await page.viewport(1440, 900);
});
afterEach(() => localStorage.clear());

const outside = vi.fn();

function Column() {
  const [w, setW] = React.useState(200);
  return (
    <div onPointerDown={outside} onClick={outside} onDoubleClick={outside} onKeyDown={outside}>
      <ColResize name="名稱" width={w} start={() => w} onWidth={setW} onReset={() => setW(200)} />
    </div>
  );
}

const graph = (
  <div style={{ width: 880 }}>
    <LayerGraph
      nodes={[
        { id: 'a', name: 'controller.py', layer: 0 },
        { id: 'b', name: 'runtime.py', layer: 1 },
        { id: 'c', name: 'model.py', layer: 2 },
      ]}
      edges={[
        { from: 'a', to: 'b', count: 3 },
        { from: 'b', to: 'c', count: 2 },
      ]}
      resizable
    />
  </div>
);
const split = (props?: Partial<React.ComponentProps<typeof SplitPane>>) => (
  <div style={{ width: 1200 }}>
    <SplitPane a={<p>主要區域</p>} b={<p>面板</p>} defaultB={420} minA={360} minB={280} storageKey="test" {...props} />
  </div>
);
const bench = (
  <div style={{ width: 1400, height: 800 }}>
    <Workbench
      storageKey="test"
      brand={{ name: 'codemap', href: '#' }}
      crumbs={[{ label: 'harness' }]}
      explorer={<p>檔案</p>}
      views={[
        { id: 'outline', title: '大綱', render: () => <p>大綱內容</p> },
        { id: 'output', title: '輸出', render: () => <p>輸出內容</p> },
      ]}
      defaultLayout={{ side: ['outline'], panel: ['output'] }}
    >
      <p>主畫面</p>
    </Workbench>
  </div>
);

interface Case {
  ui: React.ReactElement;
  name: string;
  axis: 'x' | 'y';
  /** aria-valuenow follows the pointer (1) or goes against it (-1). */
  sign: 1 | -1;
  /** One arrow key with Shift held (px). */
  shift: number;
  home?: 'min' | 'max';
  /** The press cancels the browser's own mousedown. */
  prevents: boolean;
  /** The press moves the focus to the divider by script. */
  focuses: boolean;
}
const wb = { ui: bench, shift: 64, home: 'min', prevents: false, focuses: false } as const;
const cases: [string, Case][] = [
  ['ColResize', { ui: <Column />, name: '調整「名稱」欄寬', axis: 'x', sign: 1, shift: 16, prevents: true, focuses: false }],
  ['SplitPane', { ui: split(), name: '調整面板寬度', axis: 'x', sign: 1, shift: 16, home: 'min', prevents: true, focuses: true }],
  ['LayerGraph', { ui: graph, name: '調整架構圖高度', axis: 'y', sign: 1, shift: 16, prevents: true, focuses: false }],
  ['Workbench, explorer', { ...wb, name: '檔案總管寬度', axis: 'x', sign: 1 }],
  ['Workbench, side bar', { ...wb, name: '右側欄寬度', axis: 'x', sign: -1 }],
  ['Workbench, panel', { ...wb, name: '下方面板高度', axis: 'y', sign: -1 }],
];

/** The divider of a case, its value, and pointer events at a distance from its middle along its axis. */
async function mount(c: Pick<Case, 'ui' | 'name' | 'axis'>) {
  render(c.ui);
  const sep = await screen.findByRole('separator', { name: c.name });
  const r = sep.getBoundingClientRect();
  const mid = c.axis === 'x' ? r.left + r.width / 2 : r.top + r.height / 2;
  const at = (d: number, button = 0) => ({ button, pointerId: 1, ...(c.axis === 'x' ? { clientX: mid + d, clientY: 5 } : { clientX: 5, clientY: mid + d }) });
  const attr = (a: string) => Number(sep.getAttribute(a));
  return {
    sep,
    now: () => attr('aria-valuenow'),
    min: attr('aria-valuemin'),
    max: attr('aria-valuemax'),
    down: (d = 0, button = 0) => fireEvent.pointerDown(sep, at(d, button)),
    move: (d: number) => fireEvent.pointerMove(sep, at(d)),
    up: (d = 0) => fireEvent.pointerUp(sep, at(d)),
    cancel: () => fireEvent.pointerCancel(sep, at(0)),
    /** True when the divider took the key. */
    key: (key: string, held = {}) => !fireEvent.keyDown(sep, { key, ...held }),
  };
}

describe.each(cases)('%s', (_, c) => {
  test('drags with the main button from 4 px on, live, and stops at the release', async () => {
    const d = await mount(c);
    const v0 = d.now();
    expect(d.sep.getAttribute('aria-orientation')).toBe(c.axis === 'x' ? 'vertical' : 'horizontal');
    expect(d.sep.tabIndex).toBe(0);
    d.down(0, 2);
    d.move(40);
    d.up(40);
    expect(d.now()).toBe(v0);
    d.down();
    d.move(3);
    expect(d.now()).toBe(v0);
    d.move(4);
    expect(d.now()).toBe(v0 + 4 * c.sign);
    d.move(-30);
    expect(d.now()).toBe(v0 - 30 * c.sign);
    // Once it is a drag, coming back near the start is no click.
    d.move(2);
    d.up(2);
    expect(d.now()).toBe(v0 + 2 * c.sign);
    d.move(60);
    expect(d.now()).toBe(v0 + 2 * c.sign);
  });

  test('a cancelled pointer is no click and keeps what was dragged; a double-click goes back', async () => {
    const d = await mount(c);
    const v0 = d.now();
    d.down();
    d.cancel();
    d.move(40);
    d.up(40);
    expect(d.now()).toBe(v0);
    d.down();
    d.move(-20);
    d.cancel();
    expect(d.now()).toBe(v0 - 20 * c.sign);
    fireEvent.doubleClick(d.sep);
    expect(d.now()).toBe(v0);
  });

  test('its keys', async () => {
    const d = await mount(c);
    const v0 = d.now();
    const [more, less, other] = c.axis === 'x' ? ['ArrowRight', 'ArrowLeft', 'ArrowUp'] : ['ArrowDown', 'ArrowUp', 'ArrowLeft'];
    const moved = (key: string, held?: object) => {
      const from = d.now();
      const taken = d.key(key, held);
      const by = d.now() - from;
      return { taken, by };
    };
    expect(moved(less)).toEqual({ taken: true, by: -16 * c.sign });
    expect(moved(more)).toEqual({ taken: true, by: 16 * c.sign });
    expect(moved(less, { shiftKey: true })).toEqual({ taken: true, by: -c.shift * c.sign });
    expect(moved(more, { shiftKey: true })).toEqual({ taken: true, by: c.shift * c.sign });
    // Left to the browser: Alt ← goes back a page.
    for (const held of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }]) expect(moved(less, held)).toEqual({ taken: false, by: 0 });
    expect(d.key(other)).toBe(false);
    expect(d.key('a')).toBe(false);
    if (d.now() === v0) d.key(less);
    expect(d.key('Enter')).toBe(true);
    expect(d.now()).toBe(v0);
    expect(d.key('Home')).toBe(!!c.home);
    if (c.home) expect(d.now()).toBe(d.min);
    expect(d.key('End')).toBe(!!c.home);
    if (c.home) expect(d.now()).toBe(d.max);
  });

  test('the press: the browser default and the focus', async () => {
    const d = await mount(c);
    expect(d.down()).toBe(!c.prevents);
    expect(document.activeElement === d.sep).toBe(c.focuses);
    d.up();
  });
});

test.each(cases)('%s inside a zoomed page (ConsoleLayout on a large screen): follows the pointer', async (_, c) => {
  const d = await mount({ ...c, ui: <div style={{ zoom: 1.25 }}>{c.ui}</div> });
  const v0 = d.now();
  d.down();
  d.move(-50);
  d.up(-50);
  // 50 px on screen are 40 px of the zoomed page.
  expect(Math.abs(d.now() - (v0 - 40 * c.sign))).toBeLessThanOrEqual(1);
});

test('a DataTable column inside a zoomed page grows by what the pointer moved', async () => {
  const { container } = render(
    <div style={{ zoom: 1.25, width: 900 }}>
      <DataTable
        columns={[
          { key: 'a', label: '甲', width: 300, grow: 0 },
          { key: 'b', label: '乙' },
        ]}
        rows={[{ id: '1', a: 'x', b: 'y' }]}
        urlSync={false}
      />
    </div>,
  );
  const sep = await screen.findByRole('separator', { name: '調整「甲」欄寬' });
  const head = () => (container.querySelector('.ui-dt-head [data-col="a"]') as HTMLElement).getBoundingClientRect().width;
  const w = head();
  fireEvent.pointerDown(sep, { button: 0, pointerId: 1, clientX: 400 });
  fireEvent.pointerMove(sep, { button: 0, pointerId: 1, clientX: 450 });
  fireEvent.pointerUp(sep, { button: 0, pointerId: 1, clientX: 450 });
  expect(Math.abs(head() - (w + 50))).toBeLessThanOrEqual(2);
});

test('ColResize: nothing it handles reaches the header cell around it; other buttons and keys do', async () => {
  const d = await mount(cases[0][1]);
  outside.mockClear();
  d.down();
  d.up();
  fireEvent.click(d.sep);
  fireEvent.doubleClick(d.sep);
  d.key('ArrowLeft');
  d.key('Enter');
  expect(outside).not.toHaveBeenCalled();
  d.down(0, 2);
  d.key('ArrowUp');
  expect(outside).toHaveBeenCalledTimes(2);
});

test('ColResize: clicks widen 1.5 times, twice, then back; a key in between starts over from the new width', async () => {
  const d = await mount(cases[0][1]);
  const click = () => {
    d.down();
    d.up();
    return d.now();
  };
  expect([click(), click(), click()]).toEqual([300, 400, 200]);
  click();
  d.key('ArrowLeft');
  expect(click()).toBe(426);
});

test('SplitPane: the line comes to the pointer wherever it was grabbed; the width is stored at the release only', async () => {
  const onResize = vi.fn();
  const d = await mount({ ...cases[1][1], ui: split({ onResize }) });
  d.down(-10);
  d.move(-50);
  expect(d.now()).toBe(764 - 50);
  expect(onResize.mock.calls).toEqual([[470]]);
  expect(localStorage.getItem('ui-split:test')).toBeNull();
  d.move(-60);
  d.up(-60);
  expect(localStorage.getItem('ui-split:test')).toBe('480');
  expect(onResize.mock.calls).toEqual([[470], [480]]);
  // A cancelled drag is stored too.
  d.down(-60);
  d.move(-80);
  d.cancel();
  expect(localStorage.getItem('ui-split:test')).toBe('500');
});

test('the pointer is captured, so a fast drag keeps going outside the divider', async () => {
  const capture = vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => undefined);
  for (const [, c] of cases) {
    const d = await mount(c);
    capture.mockClear();
    const press = createEvent.pointerDown(d.sep, { button: 0, pointerId: 7 });
    fireEvent(d.sep, press);
    expect(capture.mock.calls).toEqual([[7]]);
    expect(capture.mock.contexts).toEqual([d.sep]);
    d.up();
    document.body.querySelectorAll('[role="separator"]').forEach((n) => n.removeAttribute('role'));
  }
  capture.mockRestore();
});

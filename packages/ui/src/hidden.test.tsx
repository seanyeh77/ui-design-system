import type * as React from 'react';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { page } from 'vitest/browser';
import {
  ConsoleLayout,
  DataTable,
  DiffView,
  IconButton,
  LayerGraph,
  LogView,
  SegmentedControl,
  SplitPane,
  SystemDiagram,
  Tabs,
  WheelPicker,
  Workbench,
} from './index';

// A component in a closed tab or panel (display: none) has width 0. That is not a narrow screen: what it draws, and
// what the reader opened in it, stays as it was, so nothing flashes or is lost when it shows again.
beforeEach(async () => {
  localStorage.clear();
  await page.viewport(1440, 900);
});
afterEach(() => {
  cleanup();
  localStorage.clear();
});

const settle = () => new Promise((r) => setTimeout(r, 150));
const lines = Array.from({ length: 40 }, (_, i) => `int value_${i} = ${i};`);
const nodes = ['a', 'b', 'c', 'd', 'e', 'f'].map((id, i) => ({ id, name: `step_${id}`, layer: i < 5 ? 0 : 1 }));
const edges = nodes.slice(0, 5).map((n) => ({ from: n.id, to: 'f' }));

function box(width: number, height: number | undefined, node: React.ReactNode) {
  render(
    <div data-testid="box" style={{ width, height }}>
      {node}
    </div>,
  );
  return screen.getByTestId('box');
}
/** The same markup while hidden, and after it shows again. */
async function staysTheSame(el: HTMLElement) {
  await settle();
  const before = el.innerHTML;
  el.style.display = 'none';
  await settle();
  expect(el.innerHTML).toBe(before);
  el.style.display = '';
  await settle();
  expect(el.innerHTML).toBe(before);
}

const cases: [string, number, number | undefined, React.ReactNode, string][] = [
  ['SplitPane, side by side', 1100, undefined, <SplitPane key="x" a={<p>主</p>} b={<p>側</p>} />, '.ui-split:not(.is-stacked)'],
  ['SplitPane, stacked', 600, undefined, <SplitPane key="x" a={<p>主</p>} b={<p>側</p>} />, '.ui-split.is-stacked'],
  [
    'DiffView, side by side',
    900,
    undefined,
    <DiffView key="x" fileName="v.c" oldLabel="舊" newLabel="新" oldText={lines.join('\n')} newText={lines.slice(1).join('\n')} />,
    '.ui-dv.is-split',
  ],
  ['LayerGraph, fitted', 700, undefined, <LayerGraph key="x" nodes={nodes} edges={edges} />, '.ui-lg-node'],
  ['LayerGraph, timeline', 360, undefined, <LayerGraph key="x" nodes={nodes} edges={edges} timelineBelow={480} />, '.ui-lg'],
  [
    'SystemDiagram',
    700,
    undefined,
    <SystemDiagram
      key="x"
      label="圖"
      rows={[[{ id: 'a', name: '主機' }]]}
      loops={[{ id: 'l', name: '冰水', supply: { name: '送水' }, return: { name: '回水' } }]}
      zones={[{ id: 'z', name: '區', value: 1 }]}
    />,
    '.ui-sd-pipes',
  ],
  [
    'ConsoleLayout, zoomed',
    1300,
    850,
    <ConsoleLayout
      key="x"
      title="機房監控"
      main={<p>主視覺</p>}
      side={<p>側欄</p>}
      bottom={<p>底列</p>}
      extras={[{ id: 'a', node: <div style={{ height: 2000 }}>太高的卡片</div> }]}
    />,
    '.ui-console',
  ],
  ['LogView, wrapped', 400, undefined, <LogView key="x" label="輸出" lines={lines.map((l) => ({ text: l.repeat(8) }))} wrap height={200} />, '.ui-log'],
  [
    'WheelPicker',
    300,
    undefined,
    <WheelPicker
      key="x"
      label="大小"
      value="b"
      options={[
        { value: 'a', label: '小' },
        { value: 'b', label: '中', detail: '多數情況用這個' },
        { value: 'c', label: '大' },
      ]}
    />,
    '.ui-wheel-band',
  ],
  [
    'SegmentedControl',
    400,
    undefined,
    <SegmentedControl
      key="x"
      label="檢視"
      value="b"
      options={[
        { value: 'a', label: '清單' },
        { value: 'b', label: '圖' },
      ]}
    />,
    '.ui-seg-ind',
  ],
  [
    'Tabs wider than their box',
    200,
    undefined,
    <Tabs key="x" label="分頁" value="t1" items={Array.from({ length: 8 }, (_, i) => ({ id: `t${i}`, label: `分頁 ${i}` }))} />,
    '.ui-tabs.has-more-right .ui-tabs-ind',
  ],
  [
    'DataTable that scrolls sideways, with row actions',
    1000,
    undefined,
    <DataTable
      key="x"
      cards={false}
      search={false}
      urlSync={false}
      columns={['a', 'b', 'c', 'd'].map((k) => ({ key: k as 'a', label: k, width: 400, grow: 0 }))}
      rows={[{ id: '1', a: 'x', b: 'x', c: 'x', d: 'x' }]}
      rowActions={() => <IconButton icon="copy" label="複製" />}
    />,
    '.ui-dt-beside',
  ],
];
test.each(cases)('hidden for a moment: %s', async (_name, w, h, node, selector) => {
  const el = box(w, h, node);
  await waitFor(() => expect(el.querySelector(selector)).toBeTruthy());
  await staysTheSame(el);
});

test('hidden for a moment: Workbench keeps the panel the reader opened over the main view', async () => {
  const el = box(
    800,
    640,
    <Workbench brand={{ name: 'codemap', href: '#' }} explorer={<p>檔案</p>} views={[]} defaultLayout={{ side: [], panel: [] }}>
      <p>主畫面</p>
    </Workbench>,
  );
  await settle();
  const button = screen.getAllByRole('button', { name: /檔案/ })[0];
  await userEvent.setup().click(button);
  await waitFor(() => expect(el.querySelector('aside.is-open')).toBeTruthy());
  await staysTheSame(el);
});

import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Code', height: 3500 };

const nodes: UI.LayerGraphNode[] = [
  { id: 'cli', name: 'src/cli', code: true, layer: 0, size: 34 },
  { id: 'server', name: 'src/server', code: true, layer: 0, size: 88, tag: '受保護', tagTone: 'warning' },
  { id: 'parser', name: 'src/parser', code: true, layer: 1, size: 61, tag: '可修改' },
  { id: 'net', name: 'src/net', code: true, layer: 1, size: 47 },
  { id: 'storage', name: 'src/storage', code: true, layer: 2, size: 52 },
  { id: 'metrics', name: 'src/metrics', code: true, layer: 2, size: 19 },
  { id: 'util', name: 'src/util', code: true, shared: true },
  { id: 'inc', name: 'include/common', code: true, shared: true },
];
const edges = [
  { from: 'cli', to: 'parser', count: 12 },
  { from: 'cli', to: 'net', count: 3 },
  { from: 'server', to: 'parser', count: 5 },
  { from: 'server', to: 'net', count: 18 },
  { from: 'parser', to: 'storage', count: 9 },
  { from: 'net', to: 'storage', count: 6 },
  { from: 'net', to: 'metrics', inferred: true, label: '經由 `on_packet` 回呼' },
  { from: 'parser', to: 'metrics', count: 2 },
  { from: 'server', to: 'metrics', count: 4 },
  { from: 'cli', to: 'util', count: 8 },
  { from: 'server', to: 'util', count: 20 },
  { from: 'net', to: 'util', count: 13 },
  { from: 'server', to: 'inc', count: 9 },
  { from: 'parser', to: 'inc', count: 8 },
];
// two labelled lines into one box: labels split left and right
const nodes2 = [
  { id: 'src/worker', name: 'src/worker', code: true, layer: 0, size: 91 },
  { id: 'src/ucx_ib_test', name: 'src/ucx_ib_test', code: true, layer: 0, size: 22 },
  { id: 'src/server', name: 'src/server', code: true, layer: 1, size: 114 },
  { id: 'src/common', name: 'src/common', code: true, shared: true },
];
const edges2 = [
  { from: 'src/worker', to: 'src/server', inferred: true, label: '環境變數 `APP_SHM`' },
  { from: 'src/ucx_ib_test', to: 'src/server', inferred: true, label: '攔截 17 個 `ucp` 呼叫' },
  { from: 'src/worker', to: 'src/common', count: 6 },
];
// two labelled lines on the left half of one box: the second label moves up a line
const nodes3 = [
  { id: 'a', name: 'src/loader', code: true, layer: 0, size: 12 },
  { id: 'b', name: 'src/hooks', code: true, layer: 0, size: 40 },
  { id: 'c', name: 'src/cli', code: true, layer: 0, size: 18 },
  { id: 'd', name: 'src/tools', code: true, layer: 0, size: 9 },
  { id: 't', name: 'src/runtime', code: true, layer: 1, size: 75 },
];
const edges3 = [
  { from: 'a', to: 't', inferred: true, label: '經由 `dlsym` 取得' },
  { from: 'b', to: 't', inferred: true, label: '函式指標表 `ops`' },
  { from: 'c', to: 't', count: 7 },
  { from: 'd', to: 't', count: 2 },
];
export const card = {
  maxWidth: 640,
  padding: 16,
  marginBottom: 16,
  borderRadius: 'var(--radius-lg)',
  background: 'var(--surface)',
  boxShadow: 'var(--shadow-card)',
};
// Selectable lines: click a line or its label, details show beside the diagram.
export const nodes4 = [
  { id: 'worker', name: 'src/worker', code: true, layer: 0, size: 91 },
  { id: 'cli', name: 'src/cli', code: true, layer: 0, size: 18 },
  { id: 'lib', name: 'src/server', code: true, layer: 1, size: 114 },
];
export const edges4 = [
  { id: 'shm', from: 'worker', to: 'lib', inferred: true, label: '環境變數 `APP_SHM`' },
  { from: 'cli', to: 'lib', count: 7 },
];
const details: Record<string, { label: string; value: React.ReactNode }[]> = {
  shm: [
    { label: '關係', value: '環境變數 APP_SHM' },
    { label: '設定', value: <UI.InlineCode href="#child.c:141">child.c:141</UI.InlineCode> },
    { label: '讀取', value: <UI.InlineCode href="#shm.c:58">shm.c:58</UI.InlineCode> },
  ],
  'cli->lib': [
    { label: '關係', value: '函式呼叫' },
    { label: '次數', value: '7 次' },
  ],
};

function Edges() {
  const [b, setB] = React.useState<string | null>(null);
  const [e, setE] = React.useState<string | null>('shm');
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start', maxWidth: 640, marginBottom: 16 }}>
      <div style={{ ...card, flex: '1 1 340px', minWidth: 0, marginBottom: 0 }}>
        <UI.LayerGraph nodes={nodes4} edges={edges4} value={b} onChange={setB} selectedEdge={e} onSelectEdge={setE} legend={false} resizable />
      </div>
      <div style={{ ...card, flex: '1 1 220px', marginBottom: 0 }}>
        {e ? <UI.DetailList items={details[e]} /> : <span style={{ color: 'var(--ink-muted)' }}>選一條線查看細節。</span>}
      </div>
    </div>
  );
}
// the same pair both ways, phone width: the label of the line up wraps rather than lie on the line down
const nodes8 = [
  { id: 'worker', name: 'src/worker', code: true, layer: 0, size: 91 },
  { id: 'ucx', name: 'src/ucx_ib_test', code: true, layer: 0, size: 22 },
  { id: 'lib', name: 'src/server', code: true, layer: 1, size: 114 },
  { id: 'common', name: 'src/common', code: true, shared: true },
];
const edges8 = [
  { id: 'env', from: 'worker', to: 'lib', inferred: true, label: '環境變數 `APP_SHM`' },
  { id: 'hook', from: 'ucx', to: 'lib', inferred: true, label: '攔截 17 個 `ucp` 呼叫' },
  { from: 'worker', to: 'common', count: 6 },
  { id: 'ring', from: 'lib', to: 'worker', declared: true, label: '經由 `src/common` 傳資料（ring）' },
];

function BothWays() {
  const [e, setE] = React.useState<string | null>(null);
  return (
    <div style={{ ...card, maxWidth: 358 }}>
      <UI.LayerGraph
        labels={{ size: '{n} 個函式', declaredText: '由專案的 rules.json 宣告。' }}
        nodes={nodes8}
        edges={edges8}
        selectedEdge={e}
        onSelectEdge={setE}
      />
    </div>
  );
}
// a box outside the repository: above every layer, dashed, its label (labels.external, here 「repo 外」), no size bar
const nodes9 = [
  { id: 'app', name: '被追蹤的程式', external: true },
  { id: 'worker', name: 'src/worker', code: true, layer: 0, size: 91 },
  { id: 'lib', name: 'src/server', code: true, layer: 1, size: 114 },
];
const edges9 = [
  { id: 'verbs', from: 'app', to: 'lib', inferred: true, label: '攔截 `verbs`' },
  { from: 'worker', to: 'lib', count: 6 },
];

function External() {
  const [s, setS] = React.useState<string | null>(null);
  return (
    <div style={card}>
      <UI.LayerGraph labels={{ size: '{n} 個函式', external: 'repo 外' }} nodes={nodes9} edges={edges9} value={s} onChange={setS} />
    </div>
  );
}

function HoverLabels() {
  const [s, setS] = React.useState<string | null>(null);
  return (
    <div style={card}>
      <UI.LayerGraph
        labels={{ size: '{n} 個函式' }}
        nodes={nodes9}
        edges={edges9}
        selectedEdge={s}
        onSelectEdge={setS}
        edgeLabels="hover"
        storageKey="labels-on-hover"
      />
    </div>
  );
}
// A code map: the list's relations, one into a shared item, can be selected (1); on a phone
// it starts at the boxes (4); the line up from src/worker has its label beside it, and runs outside the boxes (5).
const mapNodes = [
  { id: 'ext', name: '被追蹤的程式', external: true },
  { id: 'analysis', name: 'analysis（Python）', layer: 0 },
  { id: 'cluster', name: 'cluster（Python）', layer: 0 },
  { id: 'worker', name: 'src/worker', code: true, layer: 1, size: 91 },
  { id: 'ucx', name: 'src/ucx_ib_test', code: true, layer: 1, size: 22 },
  { id: 'lib', name: 'src/server', code: true, layer: 2, size: 114 },
  { id: 'common', name: 'src/common', code: true, layer: 3, size: 13, shared: true },
];
const mapEdges = [
  { id: 'ib', from: 'ext', to: 'lib', inferred: true, label: '攔截網路呼叫（18 個函式）' },
  { id: 'ucp', from: 'ext', to: 'lib', inferred: true, label: '攔截 `ucp`（11 個函式）' },
  { id: 'uct', from: 'ext', to: 'lib', inferred: true, label: '攔截 `uct`（4 個函式）' },
  { id: 'launch', from: 'worker', to: 'ext', inferred: true, label: '啟動（execvp, fork），設定 LD_PRELOAD' },
  { id: 'a', from: 'analysis', to: 'worker', inferred: true, label: '來自 analysis（Python），執行 `worker`' },
  { id: 'c', from: 'cluster', to: 'worker', inferred: true, label: '來自 cluster（Python），執行 `worker`' },
  { id: 'cu', from: 'cluster', to: 'ucx', inferred: true, label: '執行 `ucx_ib_test`' },
  { id: 'env', from: 'worker', to: 'lib', inferred: true, label: '環境變數 `APP_SHM`' },
  { id: 'u17', from: 'ucx', to: 'lib', inferred: true, label: '17 處 `ucp` 呼叫被攔截' },
  { from: 'worker', to: 'common', count: 6 },
  { from: 'lib', to: 'common', count: 5 },
];

function CodeMap() {
  const [s, setS] = React.useState<string | null>(null);
  const [e, setE] = React.useState<string | null>(null);
  return (
    <div style={card}>
      <UI.LayerGraph
        labels={{ size: '{n} 個函式', external: 'repo 外' }}
        nodes={mapNodes}
        edges={mapEdges}
        value={s}
        onChange={setS}
        selectedEdge={e}
        onSelectEdge={setE}
        storageKey="preview-map"
      />
      <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>選取的關係：{e || '（無）'}</p>
    </div>
  );
}

export default function Preview() {
  const [s, setS] = React.useState<string | null>('net');
  return (
    <div>
      <div style={card}>
        <UI.LayerGraph labels={{ inferredText: '由規則推得，編譯器無法確認。' }} nodes={nodes} edges={edges} value={s} onChange={setS} />
      </div>
      <div style={card}>
        <UI.LayerGraph nodes={nodes2} edges={edges2} legend={false} />
      </div>
      <div style={card}>
        <UI.LayerGraph nodes={nodes3} edges={edges3} legend={false} />
      </div>
      <Edges />
      <BothWays />
      <External />
      <HoverLabels />
      <CodeMap />
    </div>
  );
}

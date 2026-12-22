import * as React from 'react';
import * as UI from '../../index';
import Preview, { card, nodes4, edges4 } from './LayerGraph.preview';

export default { title: 'Data/LayerGraph', component: UI.LayerGraph };

export const Default = { render: () => <Preview /> };

// Only inferred lines, as in a diagram built from rules: the legend lists 「推測的關係」 alone.
const edges5 = [
  { from: 'worker', to: 'lib', inferred: true, label: '環境變數 `APP_SHM`' },
  { from: 'cli', to: 'lib', inferred: true, label: '攔截 17 個 `ucp` 呼叫' },
];
export const InferredOnly = {
  render: () => (
    <div style={card}>
      <UI.LayerGraph labels={{ size: '{n} 個函式', inferredText: '由規則推得，編譯器無法確認。' }} nodes={nodes4} edges={edges5} />
    </div>
  ),
};

// TAW: short tags beside the names; in a 680 px card three boxes in a row cut the names first, never the tags.
const tagged = [
  { id: 'ctrl', name: 'controller.py', code: true, layer: 0, size: 88, tag: '可修改' },
  { id: 'route', name: 'routing.py', code: true, layer: 0, size: 64, tag: '受保護', tagTone: 'warning' as const },
  { id: 'topo', name: 'topology_builder.py', code: true, layer: 0, size: 41, tag: '可修改' },
  { id: 'oracle', name: 'harness/oracle.py', code: true, layer: 1, size: 120, tag: '受保護', tagTone: 'warning' as const },
  { id: 'runner', name: 'experiment_runner.py', code: true, layer: 1, size: 23 },
  { id: 'grader', name: 'grader.py', code: true, layer: 1, size: 18, tag: '受保護', tagTone: 'warning' as const },
];
export const Tags = {
  render: () => (
    <div style={{ ...card, maxWidth: 680 }}>
      <UI.LayerGraph
        labels={{ size: '{n} 個函式' }}
        nodes={tagged}
        edges={[
          { from: 'ctrl', to: 'oracle', count: 14 },
          { from: 'route', to: 'oracle', count: 6 },
          { from: 'topo', to: 'runner', count: 3 },
        ]}
      />
    </div>
  ),
};

// A phone-width box: the diagram scrolls, with the fade on the right and the hint under it, clear of the boxes.
export const Narrow = {
  render: () => (
    <div style={{ ...card, maxWidth: 326 }}>
      <UI.LayerGraph labels={{ size: '{n} 個函式' }} nodes={nodes4} edges={edges4} />
    </div>
  ),
};

// Shared items are boxes under the diagram, selected like the others: the boxes that use it say how often.
const nodes6 = [...nodes4, { id: 'common', name: 'src/common', code: true, shared: true }, { id: 'inc', name: 'include/app.h', code: true, shared: true }];
const edges6 = [
  ...edges4,
  { from: 'worker', to: 'common', count: 6 },
  { from: 'lib', to: 'common', count: 3 },
  { from: 'worker', to: 'inc', count: 2 },
  { from: 'cli', to: 'inc', count: 1 },
  { from: 'lib', to: 'inc', count: 9 },
];
function SharedSelect() {
  const [s, setS] = React.useState<string | null>('common');
  return (
    <div style={card}>
      <UI.LayerGraph
        labels={{ size: '{n} 個函式', shared: '共用元件', sharedMeta: '{a} 個元件使用，共 {b} 次' }}
        nodes={nodes6}
        edges={edges6}
        value={s}
        onChange={setS}
      />
    </div>
  );
}
export const SharedItems = { render: () => <SharedSelect /> };

// A data channel back up: src/server hands events to src/worker through src/common's ring. The line leaves the
// source's side, runs up a lane beside the boxes and enters the target's side; the diagram widens for it.
const nodes7 = [
  { id: 'worker', name: 'src/worker', code: true, layer: 0, size: 91 },
  { id: 'cli', name: 'src/cli', code: true, layer: 0, size: 18 },
  { id: 'ucx', name: 'src/ucx_ib_test', code: true, layer: 0, size: 22 },
  { id: 'lib', name: 'src/server', code: true, layer: 1, size: 114 },
];
const upLine = { id: 'ring', from: 'lib', to: 'worker', inferred: true, label: '經由 `src/common` 傳資料（ring）' };

function UpLine() {
  const [edge, setEdge] = React.useState<string | null>(null);
  return (
    <div style={{ ...card, maxWidth: 900 }}>
      <UI.LayerGraph
        labels={{ size: '{n} 個函式' }}
        nodes={nodes7}
        edges={[{ from: 'cli', to: 'lib', count: 7 }, { from: 'ucx', to: 'lib', count: 3 }, upLine]}
        selectedEdge={edge}
        onSelectEdge={setEdge}
      />
    </div>
  );
}
export const UpwardInferred = { render: () => <UpLine /> };

// The same pair both ways: the environment variable down, the data channel back up.
function BothWays() {
  const [box, setBox] = React.useState<string | null>(null);
  const [edge, setEdge] = React.useState<string | null>('ring');
  return (
    <div style={{ ...card, maxWidth: 900 }}>
      <UI.LayerGraph
        labels={{ size: '{n} 個函式' }}
        nodes={nodes4}
        edges={[...edges4, upLine]}
        value={box}
        onChange={setBox}
        selectedEdge={edge}
        onSelectEdge={setEdge}
      />
    </div>
  );
}
export const BothDirections = { render: () => <BothWays /> };

// The checks of a grading run: each box is a step with its state.
const checks: UI.LayerGraphNode[] = [
  { id: 'build', code: true, layer: 0 },
  { id: 'lint_style', code: true, layer: 0 },
  { id: 'run_small', code: true, layer: 1 },
  { id: 'compare_output', code: true, layer: 1 },
  { id: 'slurm_multinode_bench', code: true, layer: 2 },
  { id: 'report', code: true, layer: 2 },
];
const needEdges: UI.LayerGraphEdge[] = [
  { from: 'build', to: 'run_small', label: '需要' },
  { from: 'build', to: 'compare_output', label: '需要' },
  { from: 'run_small', to: 'slurm_multinode_bench', label: '需要' },
  { from: 'compare_output', to: 'slurm_multinode_bench', label: '需要' },
  { from: 'lint_style', to: 'report', label: '需要' },
];
const RUN: Record<string, Pick<UI.LayerGraphNode, 'status' | 'statusText' | 'progress'>>[] = [
  {},
  { build: { status: 'running' }, lint_style: { status: 'running' } },
  {
    build: { status: 'passed' },
    lint_style: { status: 'running' },
    run_small: { status: 'running', statusText: '第 1 次，共 3 次', progress: 1 / 3 },
    compare_output: { status: 'running' },
  },
  {
    build: { status: 'passed' },
    lint_style: { status: 'passed' },
    run_small: { status: 'running', statusText: '第 2 次，共 3 次', progress: 2 / 3 },
    compare_output: { status: 'failed' },
    report: { status: 'running' },
  },
  {
    build: { status: 'passed' },
    lint_style: { status: 'passed' },
    run_small: { status: 'passed' },
    compare_output: { status: 'failed' },
    slurm_multinode_bench: { status: 'skipped' },
    report: { status: 'passed' },
  },
];
function Run({ step: start = 3, width }: { step?: number; width?: number }) {
  const [step, setStep] = React.useState(start);
  const [sel, setSel] = React.useState<string | null>('run_small');
  const nodesNow = checks.map((c) => ({ status: 'waiting' as const, ...c, ...RUN[step][c.id] }));
  return (
    <div style={{ ...card, maxWidth: width }}>
      <UI.LayerGraph
        label="評測步驟"
        nodes={nodesNow}
        edges={needEdges}
        value={sel}
        onChange={setSel}
        nameLines={2}
        timelineBelow={480}
        legend={false}
        toolbar={<UI.Button onClick={() => setStep((s) => (s + 1) % RUN.length)}>下一步</UI.Button>}
      />
    </div>
  );
}

/** status, statusText and progress on each box: the state of a step in a run; lines labelled 「需要」. */
export const RunStatus = { render: () => <Run /> };

/** Under timelineBelow (480 px here): a vertical timeline with each step's state and 「需要 …」. */
export const RunTimeline = { render: () => <Run width={360} /> };

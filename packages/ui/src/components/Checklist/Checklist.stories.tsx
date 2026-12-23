import * as React from 'react';
import * as UI from '../../index';
import Preview from './Checklist.preview';

export default { title: 'Status/Checklist', component: UI.Checklist };

export const Default = { render: () => <Preview /> };

const PLAN = [
  { group: '環境', title: 'SSH 連線', ok: '連線 38 ms' },
  { group: '環境', title: '載入模組', ok: 'gcc 13.2、openmpi 5.0' },
  { group: '環境', title: '磁碟空間', ok: '剩 41 GB' },
  { group: '編譯', title: '編譯程式', ok: '用時 6.2 秒' },
  { group: '編譯', title: '編譯警告', ok: '沒有警告' },
  { group: '正確性', title: '小測資 1', ok: '答案正確，0.8 秒' },
  { group: '正確性', title: '小測資 2', ok: '', bad: '第 12 行輸出不同' },
  { group: '正確性', title: '大測資', ok: '答案正確，14.6 秒' },
  { group: '正確性', title: '記憶體用量', ok: '最高 2.1 GB，上限 4 GB' },
];
function logOf(title: string, failed: boolean): UI.LogLine[] {
  const lines: UI.LogLine[] = [
    { text: `$ arena check "${title}"`, at: 0 },
    { text: '連到 node07.cluster', at: 1200 },
    { text: '開始檢查', at: 2400 },
  ];
  return failed
    ? [
        ...lines,
        { text: 'expected: 4.000001', at: 5100 },
        { text: 'got:      4.000013', at: 5100 },
        { text: 'FAIL 第 12 行輸出不同', at: 5300, stream: 'stderr' },
      ]
    : [...lines, { text: 'OK', at: 6200 }];
}

/** Checks that run one by one: 「下一項」 moves the run on, every count and bar follows; a row's action opens its
 *  output in a Drawer. */
function Demo({ width, start = 6, plan = PLAN }: { width?: number; start?: number; plan?: { group: string; title: string; ok: string; bad?: string }[] }) {
  const [step, setStep] = React.useState(start);
  const [open, setOpen] = React.useState<number | null>(null);
  const status = (i: number): UI.ChecklistStatus => (i < step ? (plan[i].bad ? 'failed' : 'passed') : i === step ? 'running' : 'waiting');
  const groups: UI.ChecklistGroup[] = [...new Set(plan.map((p) => p.group))].map((g) => ({
    id: g,
    title: g,
    items: plan.flatMap((p, i) =>
      p.group !== g
        ? []
        : [
            {
              id: String(i),
              title: p.title,
              status: status(i),
              result: status(i) === 'failed' ? p.bad : status(i) === 'passed' ? p.ok : status(i) === 'running' ? '執行中，已 3 秒' : undefined,
              onOpen: () => setOpen(i),
            },
          ],
    ),
  }));
  return (
    <div style={{ maxWidth: width, display: 'grid', gap: 16 }}>
      <div>
        <UI.Button onClick={() => setStep((s) => (s >= plan.length ? 0 : s + 1))}>下一項</UI.Button>
      </div>
      <UI.Checklist label="提交前檢查" groups={groups} />
      <UI.Drawer open={open != null} onOpenChange={(o) => !o && setOpen(null)} title={open != null ? plan[open].title : ''} width={560}>
        {open != null ? (
          <UI.LogView
            label={`${plan[open].title} 的輸出`}
            title={`${plan[open].title} 的輸出`}
            lines={logOf(plan[open].title, status(open) === 'failed')}
            wrap
          />
        ) : null}
      </UI.Drawer>
    </div>
  );
}

/** The whole list mid-run, one failure. */
export const MidRun = { render: () => <Demo width={820} /> };

/** Under 560 px of its own width: the result under the name. */
export const Narrow = { render: () => <Demo width={360} /> };

/** Everything passed. */
export const AllPassed = {
  render: () => <Demo width={820} start={99} plan={PLAN.map(({ group, title, ok }) => ({ group, title, ok: ok || '答案正確，1.1 秒' }))} />,
};

/** bare inside a Card: the Card is the frame. An error check counts in the total and is written beside it; statusText
 *  and tone are one check's own words and colour. */
export const BareInCard = {
  render: () => (
    <div style={{ maxWidth: 640 }}>
      <UI.Card title="提交前檢查">
        <UI.Checklist
          bare
          statusLabels={{ error: '評測系統錯誤' }}
          groups={[
            {
              id: 'env',
              title: '環境',
              items: [
                { id: 'a', title: 'SSH 連線', status: 'passed', result: '連線 38 ms' },
                { id: 'b', title: '載入模組', status: 'passed', statusText: '通過（舊版）', result: '用 11 月的評測程式通過' },
              ],
            },
            {
              id: 'test',
              title: '正確性',
              items: [
                { id: 'c', title: '小測資 1', status: 'passed', statusText: '最近一次未通過', tone: 'warning', result: '12/20 通過過一次' },
                { id: 'd', title: '小測資 2', status: 'failed', result: '第 12 行輸出不同', onOpen: () => {} },
                { id: 'e', title: '大測資', status: 'error', result: '評測主機沒有回應', onOpen: () => {} },
              ],
            },
          ]}
        />
      </UI.Card>
    </div>
  ),
};

/** A skipped check does not count; summary={false} leaves out the overall count. */
export const SkippedNoSummary = {
  render: () => (
    <UI.Checklist
      summary={false}
      groups={[
        {
          id: 'deploy',
          title: '部署前確認',
          items: [
            { id: 'a', title: '設定檔格式', status: 'passed', result: '沒有錯誤' },
            { id: 'b', title: '資料庫遷移', status: 'skipped', result: '這次沒有遷移' },
            { id: 'c', title: '金鑰到期日', status: 'passed', result: '還有 82 天' },
          ],
        },
      ]}
    />
  ),
};

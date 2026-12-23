import * as React from 'react';
import * as UI from '../../index';
import Preview, { JOBS, JSL, Zones, type Job } from './DataTable.preview';

export default { title: 'Data/DataTable', component: UI.DataTable };

export const Default = { render: () => <Preview /> };

// Loading: the toolbar and header stay, skeleton rows of the columns' shape hold the rows' place. 「載入完成」 shows
// the rows; a table without summary tabs says how many there are (「6 筆」).
const JOB_COLUMNS: UI.DataTableColumn<Job>[] = [
  { key: 'title', label: '標題', secondary: (r) => r.note },
  {
    key: 'status',
    label: '狀態',
    mobile: 'status',
    render: (r) => <UI.Badge status={r.status}>{JSL[r.status]}</UI.Badge>,
    searchText: (r) => JSL[r.status] ?? '',
  },
  { key: 'secs', label: '長度', format: 'duration' },
  { key: 'created', label: '建立時間', format: 'relative' },
];
function LoadingTable() {
  const [rows, setRows] = React.useState<Job[] | null>(null);
  return (
    <div style={{ padding: 20, display: 'grid', gap: 12, justifyItems: 'start' }}>
      <UI.Button onClick={() => setRows(rows ? null : JOBS)}>{rows ? '重新載入' : '載入完成'}</UI.Button>
      <div style={{ justifySelf: 'stretch' }}>
        <UI.DataTable<Job> caption="處理紀錄" urlSync={false} rows={rows ?? []} loading={!rows} pageSize={6} unit="個" columns={JOB_COLUMNS} />
      </div>
    </div>
  );
}
export const Loading = { render: () => <LoadingTable /> };

// A results list on one page: the summary counts carry their unit, and the count above the table is the only count
// (no 「第 1–6 筆，共 6 筆」 below it).
const NOTES = [
  { id: 'n1', loc: 'src/worker/main.c:42', text: '找不到 child.c，完整路徑應為 src/worker/child.c:86', status: 'fail' },
  { id: 'n2', loc: 'src/server/shm.c:58', text: '環境變數 APP_SHM 由 child.c:141 設定，在這裡讀取', status: 'review' },
  { id: 'n3', loc: 'src/cli/args.c:17', text: '參數順序與說明文件一致', status: 'done' },
  { id: 'n4', loc: 'src/server/hooks/ops.c:74', text: 'ops 表格的第 3 項是 NULL，請在 ops.c:70 加上判斷', status: 'fail' },
  { id: 'n5', loc: 'include/app.h:12', text: '巨集名稱重複定義', status: 'review' },
  { id: 'n6', loc: 'src/worker/child.c:141', text: '設定 APP_SHM', status: 'done' },
];
const NOTE_STATUS: Record<UI.BadgeStatus, string> = { draft: '草稿', doing: '進行中', fail: '錯誤', review: '要確認', done: '通過' };
export const OnePageSummary = {
  render: () => (
    <div style={{ maxWidth: 960 }}>
      <UI.DataTable
        caption="檢查筆記"
        rows={NOTES}
        urlSync={false}
        unit="則"
        summary={{
          key: 'status',
          items: [
            { value: 'fail', label: '錯誤' },
            { value: 'review', label: '要確認' },
          ],
        }}
        columns={[
          { key: 'loc', label: '位置', width: 220, render: (r) => <UI.InlineCode href={'#' + r.loc}>{r.loc}</UI.InlineCode>, searchText: (r) => r.loc },
          { key: 'text', label: '說明', long: true, grow: 2 },
          {
            key: 'status',
            label: '狀態',
            width: 120,
            mobile: 'status',
            render: (r) => <UI.Badge status={r.status as UI.BadgeStatus}>{NOTE_STATUS[r.status as UI.BadgeStatus]}</UI.Badge>,
            searchText: (r) => NOTE_STATUS[r.status as UI.BadgeStatus],
          },
        ]}
      />
    </div>
  ),
};

// A table beside a 440 px detail panel. At 1280 px the five columns fit; narrower, the table scrolls, with a fade on
// the right and a line under it naming the columns on the right, and no heading is cut while it fits.
const CALLERS = [
  { id: 'c1', fn: 'app_init', file: 'src/server/init.c', n: 12, via: '直接呼叫', dist: 1 },
  { id: 'c2', fn: 'shm_open_ring', file: 'src/server/shm.c', n: 7, via: '函式指標', dist: 2 },
  { id: 'c3', fn: 'child_spawn', file: 'src/worker/child.c', n: 4, via: '直接呼叫', dist: 1 },
  { id: 'c4', fn: 'ucp_hook_progress', file: 'src/server/hooks/ops.c', n: 17, via: '攔截', dist: 3 },
];
export const BesidePanel = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
      <div style={{ flex: '1 1 300px', minWidth: 0 }}>
        <UI.DataTable
          caption="呼叫者"
          rows={CALLERS}
          urlSync={false}
          search={false}
          columns={[
            { key: 'fn', label: '函式', width: 160, mono: true },
            { key: 'file', label: '檔案', width: 220, render: (r) => <UI.InlineCode href={'#' + r.file}>{r.file}</UI.InlineCode>, searchText: (r) => r.file },
            { key: 'n', label: '呼叫次數', numeric: true, unit: '次', width: 112 },
            { key: 'via', label: '經由', width: 120 },
            { key: 'dist', label: '距離', numeric: true, unit: '層', width: 96 },
          ]}
        />
      </div>
      <div
        style={{ flex: '0 1 440px', minWidth: 0, padding: 16, borderRadius: 'var(--radius-lg)', background: 'var(--surface)', boxShadow: 'var(--shadow-card)' }}
      >
        <UI.DetailList
          items={[
            { label: '函式', value: 'app_init' },
            { label: '檔案', value: 'src/server/init.c' },
          ]}
        />
      </div>
    </div>
  ),
};

/** Rules that apply top first: the person drags them into order (the grip shows on hover, always on touch). */
export const Reorder = {
  render: function Reorder() {
    const [rows, setRows] = React.useState([
      { id: 1, when: '包含「全聯」', to: '居家' },
      { id: 2, when: '包含「Uber」', to: '交通' },
      { id: 3, when: `金額大於 ${UI.format.money(10000)}`, to: '大額' },
      { id: 4, when: '其他', to: '未分類' },
    ]);
    return (
      <div style={{ padding: 20, maxWidth: 640 }}>
        <UI.Card padding={false}>
          <UI.DataTable
            label="分類規則"
            urlSync={false}
            rows={rows}
            columns={[
              { key: 'when', label: '條件' },
              { key: 'to', label: '分類' },
            ]}
            onReorder={(next) => setRows(next)}
          />
        </UI.Card>
      </div>
    );
  },
};

/** A live leaderboard: standing bars, the reader's own row, and rows that hold still until 「重新排序」. */
export const Leaderboard = {
  render: function Leaderboard() {
    const [rows, setRows] = React.useState(() =>
      ['阿明', '小華', '佳穎', '志豪', '雅婷', '冠宇', '怡君', '建宏', '淑芬', '俊傑', '美玲', '家豪'].map((name, i) => ({
        id: name,
        name,
        score: 980 - i * 47 - (i % 3) * 11,
        ms: 120 + i * 9,
      })),
    );
    return (
      <div style={{ padding: 20, maxWidth: 760 }}>
        <UI.Card padding={false}>
          <UI.DataTable
            label="排行榜"
            urlSync={false}
            rows={rows}
            place
            holdOrder
            isMine={(r) => r.id === '俊傑'}
            defaultSort={[{ key: 'score' }]}
            action={
              <UI.Button onClick={() => setRows((rs) => rs.map((r, i) => (i % 4 === 1 ? { ...r, score: r.score + 90 + i * 7 } : r)))}>更新分數</UI.Button>
            }
            columns={[
              { key: 'name', label: '隊伍' },
              { key: 'score', label: '分數', numeric: true, standing: true, better: 'higher', unit: '分' },
              { key: 'ms', label: '耗時', numeric: true, better: 'lower', unit: 'ms' },
            ]}
          />
        </UI.Card>
      </div>
    );
  },
};

/** Short details under a row: label and value pairs, several rows open at once; cards use 「顯示細節」. */
export const RowDetails = {
  render: () => (
    <div style={{ padding: 20, maxWidth: 760 }}>
      <UI.Card padding={false}>
        <UI.DataTable
          label="測資結果"
          urlSync={false}
          rows={[
            { id: '1', name: '測資 #1 小 n', result: 'done' as UI.BadgeStatus, ms: 40, mem: 3.1 },
            { id: '2', name: '測資 #2 隨機', result: 'done' as UI.BadgeStatus, ms: 310, mem: 12.4 },
            { id: '3', name: '測資 #3 大 n', result: 'fail' as UI.BadgeStatus, ms: 2000, mem: 48 },
            { id: '4', name: '測資 #4 邊界', result: 'fail' as UI.BadgeStatus, ms: 20, mem: 3 },
          ]}
          columns={[
            { key: 'name', label: '測資' },
            { key: 'result', label: '結果', render: (r) => <UI.Badge status={r.result}>{r.result === 'done' ? '通過' : '失敗'}</UI.Badge> },
            { key: 'ms', label: '耗時', numeric: true, unit: 'ms' },
            { key: 'mem', label: '記憶體', numeric: true, unit: 'MB', decimals: 1 },
          ]}
          details={(r) =>
            r.id === '3'
              ? [
                  { label: '原因', value: '超過時間上限 2 s，已停止' },
                  { label: '輸入規模', value: 'n = 10,000,000' },
                ]
              : r.id === '4'
                ? [
                    { label: '第一個不同', value: '第 3 行' },
                    { label: '預期', value: <code>-2147483648</code> },
                    { label: '你的輸出', value: <code>2147483648</code> },
                  ]
                : null
          }
        />
      </UI.Card>
    </div>
  ),
};

/** groupBy with header 'band' and 48 px rows: every group folds. */
export const GroupedBand = {
  render: () => (
    <div style={{ padding: 20, maxWidth: 720 }}>
      <Zones header="band" density="comfortable" />
    </div>
  ),
};

/** fill: the table takes the height its Card is given; the rows scroll inside. */
export const Fill = {
  render: () => (
    <div style={{ padding: 20, maxWidth: 400 }}>
      <UI.Card title="各區環境" padding={false} style={{ height: 260 }}>
        <UI.DataTable
          label="各區環境"
          fill
          rows={Array.from({ length: 30 }, (_, i) => ({ id: 'z' + i, name: '區域 ' + (i + 1), rh: 40 + (i % 12) }))}
          urlSync={false}
          toolbar={false}
          pageSize={30}
          density="compact"
          columns={[
            { key: 'name', label: '區域', width: 120 },
            { key: 'rh', label: '濕度', numeric: true, unit: '%' },
          ]}
        />
      </UI.Card>
    </div>
  ),
};

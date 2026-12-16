import * as React from 'react';
import * as UI from '../../index';

export default { title: 'Data/DataTable', component: UI.DataTable };

const NAMES = [
  '叢集監控',
  '帳號整合',
  '資料備份',
  '成本報表',
  '日誌搜尋',
  '告警通知',
  '權限管理',
  '容器部署',
  '效能分析',
  '使用者回饋',
  'API 閘道',
  '排程系統',
  '檔案上傳',
  '計費模組',
  '行動版首頁',
  '搜尋最佳化',
  '設計系統',
  '資料匯入',
  '安全稽核',
  '文件網站',
  '模型推論',
  '儲存擴充',
  '網路拓樸',
  '測試平台',
];
const OWN = ['王小明', '李小華', '陳大同', '林美玲', '張志豪', '黃雅婷'],
  ST: UI.BadgeStatus[] = ['draft', 'doing', 'review', 'done', 'fail'];
const rows = NAMES.map((n, i) => {
  return {
    id: i + 1,
    name: n,
    owner: OWN[(i * 5 + 1) % 6],
    status: ST[(i * 7 + 2) % 5],
    progress: [12, 64, 88, 100, 40, 25, 72, 100, 55, 90, 33, 100, 8, 61, 100, 47, 79, 18, 100, 66, 52, 95, 30, 84][i],
    budget: (((i * 137) % 23) + 2) * 85000,
    // 2026/10/01 to 2026/11/04, one per row
    updated: '2026-' + (i < 10 ? '10-' + String(i * 3 + 1).padStart(2, '0') : '11-0' + ((i % 4) + 1)),
  };
});
const STL: Record<UI.BadgeStatus, string> = { draft: '草稿', doing: '進行中', review: '審核中', done: '完成', fail: '失敗' };
function D() {
  return (
    <div style={{ padding: 20 }}>
      <UI.DataTable
        caption="專案"
        rows={rows}
        selectable={true}
        search={{ placeholder: '搜尋名稱、負責人、狀態' }}
        filters={[
          {
            key: 'status',
            label: '狀態',
            options: ST.map((s) => {
              return { value: s, label: STL[s] };
            }),
          },
          { key: 'owner', label: '負責人' },
          { key: 'budget', label: '預算', type: 'range', scale: 10000, unitLabel: '單位：萬' },
        ]}
        totals={{ budget: 'sum', progress: 'avg' }}
        bulkActions={(ids, clear) => {
          return [
            <UI.Button key="e" variant="secondary" onClick={clear}>
              匯出
            </UI.Button>,
            <UI.Button key="d" variant="danger" confirm={{ title: '刪除選取的專案？' }} onClick={clear}>
              刪除
            </UI.Button>,
          ];
        }}
        rowActions={(r) => {
          return [<UI.IconButton key="e" label={'編輯 ' + r.name} icon={'pencil-simple'} />, <UI.IconButton key="d" label={'刪除 ' + r.name} icon={'trash'} />];
        }}
        columns={[
          {
            key: 'name',
            label: '名稱',
            render(r) {
              return <strong>{r.name}</strong>;
            },
          },
          { key: 'owner', label: '負責人' },
          {
            key: 'status',
            label: '狀態',
            mobile: 'status',
            sortValue(r) {
              return ST.indexOf(r.status);
            },
            searchText(r) {
              return STL[r.status];
            },
            render(r) {
              return <UI.Badge status={r.status} />;
            },
          },
          { key: 'progress', label: '進度', format: 'percent', decimals: 0, unit: '%' },
          { key: 'budget', label: '預算', format: 'money' },
          // Off at first: turn it on in 「欄位」.
          { key: 'updated', label: '更新日期', format: 'date', hidden: true },
        ]}
      />
    </div>
  );
}
export const Default = { render: () => <D /> };

// The defaults from plain columns: the main text column first takes the room left; status, source, length, words and
// date hug their content. Failed rows say why in a second line and offer 「重試」; running rows say how far.
type Job = { id: string; title: string; status: UI.BadgeStatus; source: string; secs: number; words: number; created: string; note?: string };
const NOW = Date.now();
const ago = (h: number) => new Date(NOW - h * 3600000).toISOString();
const JOBS: Job[] = [
  { id: 't1', title: '第 12 次週會錄音', status: 'doing', source: 'YouTube', secs: 2802, words: 6120, created: ago(0.4), note: '處理中 42%' },
  { id: 't2', title: '產品訪談：物流業者', status: 'fail', source: '上傳', secs: 6889, words: 0, created: ago(3), note: '音訊格式不支援，請轉成 MP3 後重試' },
  { id: 't3', title: '課程錄影 第 3 週：作業系統排程', status: 'done', source: 'Google Drive', secs: 5410, words: 21980, created: ago(26) },
  { id: 't4', title: '客服通話抽樣', status: 'done', source: '上傳', secs: 1530, words: 5210, created: ago(50) },
  { id: 't5', title: 'Podcast 第 48 集', status: 'done', source: 'YouTube', secs: 3725, words: 15402, created: ago(120) },
  { id: 't6', title: '董事會會議（上半場）', status: 'fail', source: '上傳', secs: 90, words: 0, created: ago(180), note: '檔案只有 1:30，可能上傳不完整' },
];
const JSL: Partial<Record<UI.BadgeStatus, string>> = { doing: '進行中', fail: '失敗', done: '完成' };
export const Defaults = {
  render: () => (
    <div style={{ padding: 20 }}>
      <UI.DataTable<Job>
        caption="處理紀錄"
        rows={JOBS}
        urlKey="jobs"
        storageKey="story-jobs"
        selectable
        search={{ placeholder: '搜尋標題、來源' }}
        summary={{
          key: 'status',
          items: [
            { value: 'doing', label: '進行中' },
            { value: 'done', label: '完成' },
            { value: 'fail', label: '失敗' },
          ],
        }}
        filters={[{ key: 'source', label: '來源' }]}
        bulkActions={(ids, clear) => (
          <UI.Button variant="secondary" onClick={clear}>
            重試
          </UI.Button>
        )}
        rowActions={(r) => (r.status === 'fail' ? <UI.IconButton label={'重試 ' + r.title} icon="arrows-clockwise" /> : null)}
        columns={[
          { key: 'title', label: '標題', secondary: (r) => r.note },
          {
            key: 'status',
            label: '狀態',
            mobile: 'status',
            render: (r) => <UI.Badge status={r.status}>{JSL[r.status]}</UI.Badge>,
            searchText: (r) => JSL[r.status] ?? '',
          },
          { key: 'source', label: '來源' },
          { key: 'secs', label: '長度', format: 'duration' },
          { key: 'words', label: '字數', numeric: true, unit: '字' },
          { key: 'created', label: '建立時間', format: 'relative' },
        ]}
      />
    </div>
  ),
};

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
        <UI.DataTable<Job> caption="處理紀錄" urlSync={false} rows={rows ?? []} loading={!rows} loadingRows={4} unit="個" columns={JOB_COLUMNS} />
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
        summary={{
          key: 'status',
          unit: '則',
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
// the right and a 「向右捲動」 hint under it, and no heading is cut while it fits.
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

// Long text in narrow columns (a 600 px table): each row has a caret on the left that opens its long columns in full
// below the row. With a mouse, a cut-off cell also shows its text on hover; on a touch screen there is no Tooltip.
const CHECKS = [
  {
    id: 'k1',
    fn: 'worker_spawn',
    ok: true,
    note: '先 fork 再 execve，子行程繼承 APP_SHM；父行程等到 ring 建好才回傳，避免子行程搶先寫入。',
    desc: '預測和實際呼叫順序一致。setenv 在 fork 之前，所以子行程一定看得到環境變數。',
  },
  {
    id: 'k2',
    fn: 'ring_push',
    ok: false,
    note: '以為滿了會覆蓋最舊的資料，實際上回傳 -EAGAIN 並丟掉新的一筆，呼叫端沒有檢查回傳值。',
    desc: '要確認：ucx_ib_test 在 ring 滿時是否需要重試。目前會默默少一筆統計。',
  },
  { id: 'k3', fn: 'hook_ucp_put', ok: true, note: '攔截後記錄大小與時間，再呼叫原本的 ucp_put_nbx。', desc: '和讀程式碼的結果相同。' },
];
export const NarrowLongText = {
  render: () => (
    <div style={{ maxWidth: 600 }}>
      <UI.DataTable
        caption="檢查筆記"
        rows={CHECKS}
        urlSync={false}
        search={false}
        columns={[
          { key: 'fn', label: '函式', width: 128, mono: true },
          {
            key: 'ok',
            label: '結果',
            width: 88,
            render: (r) => <UI.Badge status={r.ok ? 'done' : 'fail'}>{r.ok ? '正確' : '錯誤'}</UI.Badge>,
            searchText: (r) => (r.ok ? '正確' : '錯誤'),
          },
          { key: 'note', label: '筆記內容', long: true, width: 160 },
          { key: 'desc', label: '說明', long: true, width: 160 },
        ]}
      />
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

type Level = { id: string; level: number; on: boolean; name: string; zones: number };
function Levels() {
  const [rows, setRows] = React.useState<Level[]>([
    { id: 'L0', level: 0, on: true, name: '1F', zones: 12 },
    { id: 'L1', level: 3.6, on: true, name: '2F', zones: 18 },
    { id: 'L2', level: 7.2, on: false, name: '', zones: 18 },
    { id: 'L3', level: 10.8, on: true, name: 'RF', zones: 3 },
  ]);
  const n = rows.filter((r) => r.on).length;
  const set = (id: string, patch: Partial<Level>) => setRows(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  return (
    <div style={{ padding: 20, maxWidth: 760 }}>
      <UI.DataTable
        caption="層清單"
        urlSync={false}
        toolbar={false}
        rows={rows}
        columns={[
          { key: 'level', label: '高度', numeric: true, unit: 'm', decimals: 1 },
          {
            key: 'on',
            label: '建立',
            sortable: false,
            headerCheck: {
              checked: n === rows.length ? true : n ? 'mixed' : false,
              label: `全部建立（已勾 ${n} 層，共 ${rows.length} 層）`,
              onChange: (v) => setRows(rows.map((r) => ({ ...r, on: v }))),
            },
            render: (r) => <UI.Checkbox checked={r.on} aria-label={`建立 ${r.level} m`} onChange={(v) => set(r.id, { on: v })} />,
          },
          {
            key: 'name',
            label: '名稱',
            sortable: false,
            render: (r) => <UI.TextField label="名稱" hideLabel value={r.name} placeholder="例如 3F" onChange={(v) => set(r.id, { name: v })} />,
          },
          { key: 'zones', label: '區域數', numeric: true },
        ]}
      />
    </div>
  );
}
/** headerCheck: a column of checkboxes with a three-state check in its heading. */
export const HeaderCheck = { render: () => <Levels /> };

import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Data', height: 3100 };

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
const OWN = ['王小明', '李小華', '陳大同', '林美玲', '張志豪', '黃雅婷'];
const ST: UI.BadgeStatus[] = ['draft', 'doing', 'review', 'done', 'fail'];
const rows = NAMES.map((n, i) => ({
  id: i + 1,
  name: n,
  owner: OWN[(i * 5 + 1) % 6],
  status: ST[(i * 7 + 2) % 5],
  progress: [12, 64, 88, 100, 40, 25, 72, 100, 55, 90, 33, 100, 8, 61, 100, 47, 79, 18, 100, 66, 52, 95, 30, 84][i],
  budget: (((i * 137) % 23) + 2) * 85000,
  // 2026/10/01 to 2026/11/04, one per row
  updated: '2026-' + (i < 10 ? '10-' + String(i * 3 + 1).padStart(2, '0') : '11-0' + ((i % 4) + 1)),
}));
const STL: Record<UI.BadgeStatus, string> = { draft: '草稿', doing: '進行中', review: '審核中', done: '完成', fail: '失敗' };
// The defaults from plain columns: the main text column first takes the room left; status, source, length, words
// and date hug their content. Failed rows say why in a second line and offer 「重試」; running rows say how far.
const NOW = Date.now();

const ago = (h: number) => new Date(NOW - h * 3600000).toISOString();
export type Job = { id: string; title: string; status: UI.BadgeStatus; source: string; secs: number; words: number; created: string; note?: string };
export const JOBS: Job[] = [
  { id: 't1', title: '第 12 次週會錄音', status: 'doing', source: 'YouTube', secs: 2802, words: 6120, created: ago(0.4), note: '處理中 42%' },
  {
    id: 't2',
    title: '產品訪談：物流業者',
    status: 'fail',
    source: '上傳',
    secs: 6889,
    words: 0,
    created: ago(3),
    note: '音訊格式不支援，請轉成 MP3 後重試',
  },
  { id: 't3', title: '課程錄影 第 3 週：作業系統排程', status: 'done', source: 'Google Drive', secs: 5410, words: 21980, created: ago(26) },
  { id: 't4', title: '客服通話抽樣', status: 'done', source: '上傳', secs: 1530, words: 5210, created: ago(50) },
  { id: 't5', title: 'Podcast 第 48 集', status: 'done', source: 'YouTube', secs: 3725, words: 15402, created: ago(120) },
  {
    id: 't6',
    title: '董事會會議（上半場）',
    status: 'fail',
    source: '上傳',
    secs: 90,
    words: 0,
    created: ago(180),
    note: '檔案只有 1:30，可能上傳不完整',
  },
  { id: 't7', title: '新人訓練：資安基礎', status: 'done', source: 'Google Drive', secs: 2210, words: 8930, created: ago(300) },
];
export const JSL: Partial<Record<UI.BadgeStatus, string>> = { doing: '進行中', fail: '失敗', done: '完成' };

function Jobs() {
  return (
    <div style={{ padding: 20 }}>
      <UI.DataTable
        caption="處理紀錄"
        rows={JOBS}
        urlKey="jobs"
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
          {
            key: 'title',
            label: '標題',
            secondary: (r) => r.note,
          },
          {
            key: 'status',
            label: '狀態',
            mobile: 'status',
            render: (r) => <UI.Badge status={r.status}>{JSL[r.status]}</UI.Badge>,
            searchText: (r) => JSL[r.status] ?? '',
          },
          { key: 'source', label: '來源' },
          { key: 'secs', label: '長度', format: 'duration' },
          {
            key: 'words',
            label: '字數',
            numeric: true,
            unit: '字',
            secondary: (r) => (r.words ? '約 ' + Math.max(1, Math.round(r.words / 300)) + ' 分鐘' : null),
          },
          { key: 'created', label: '建立時間', format: 'relative' },
        ]}
      />
    </div>
  );
}

function D() {
  return (
    <div style={{ padding: 20 }}>
      <UI.DataTable
        caption="專案"
        rows={rows}
        search={{ placeholder: '搜尋名稱、負責人、狀態' }}
        filters={[
          {
            key: 'status',
            label: '狀態',
            options: ST.map((s) => ({ value: s, label: STL[s] })),
          },
          { key: 'owner', label: '負責人' },
          { key: 'budget', label: '預算', type: 'range', scale: 10000, unitLabel: '單位：萬' },
        ]}
        totals={{ budget: 'sum', progress: 'avg' }}
        bulkActions={(ids, clear) => [
          <UI.Button key="e" variant="secondary" onClick={clear}>
            匯出
          </UI.Button>,
          <UI.Button key="d" variant="danger" confirm={{ title: '刪除 ' + ids.length + ' 筆專案？', body: '刪除後無法復原。' }} onClick={clear}>
            刪除
          </UI.Button>,
        ]}
        rowActions={(r) => [
          <UI.IconButton key="e" label={'編輯 ' + r.name} icon="pencil-simple" />,
          <UI.IconButton key="d" label={'刪除 ' + r.name} icon="trash" />,
        ]}
        columns={[
          {
            key: 'name',
            label: '名稱',
            render: (r) => <strong>{r.name}</strong>,
          },
          { key: 'owner', label: '負責人' },
          {
            key: 'status',
            label: '狀態',
            mobile: 'status',
            sortValue: (r) => ST.indexOf(r.status),
            searchText: (r) => STL[r.status],
            render: (r) => <UI.Badge status={r.status} />,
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
// long text in narrow columns: the caret on the left opens the row's long columns in full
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

function Long() {
  return (
    <div style={{ padding: '0 20px 20px', maxWidth: 600 }}>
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
            mobile: 'status',
            width: 88,
            render: (r) => <UI.Badge status={r.ok ? 'done' : 'fail'}>{r.ok ? '正確' : '錯誤'}</UI.Badge>,
            searchText: (r) => (r.ok ? '正確' : '錯誤'),
          },
          { key: 'note', label: '筆記內容', long: true, width: 160 },
          { key: 'desc', label: '說明', long: true, width: 160 },
        ]}
      />
    </div>
  );
}

// A page with its own 14 px / 22 px text: a cut long cell and the location links beside it are still 24 px
// targets, and a link cut off by its cell does not crowd the next one.
function LongLinks() {
  const loc = (f: string) => (
    <UI.InlineCode look="location" href={'#' + f}>
      {f}
    </UI.InlineCode>
  );
  const refs = (s: string) =>
    s.split(/(\S+\.\w+:\d+)/).map((p, i) =>
      i % 2 ? (
        <UI.InlineCode key={i} look="location" href={'#' + p}>
          {p}
        </UI.InlineCode>
      ) : (
        p
      ),
    );
  const rows = [
    {
      id: 'L1',
      at: 'go_http.go:12',
      why: 'net/go_http.go:12 呼叫 route() 之前就回傳，路由表不會建立。',
      state: '錯誤',
      text: '筆記說 handler 會呼叫 router，程式碼裡找不到這個呼叫，只在註解出現。',
    },
    {
      id: 'L2',
      at: 'tshelper.ts:44',
      why: 'ts/tshelper.ts:44 先讀 tsconfig 再解析 import。',
      state: '待確認',
      text: '待確認：讀設定檔和建立 import 圖的順序，和筆記寫的相反。',
    },
    { id: 'L3', at: 'ring.c:12', why: '相同。', state: '正確', text: '相同。' },
  ];
  return (
    <div style={{ padding: '0 20px 20px', maxWidth: 600, fontSize: 14, lineHeight: '22px' }}>
      <UI.DataTable
        caption="位置與說明"
        rows={rows}
        urlSync={false}
        search={false}
        columns={[
          {
            key: 'at',
            label: '位置',
            width: 120,
            grow: 0,
            render: (r) => loc(r.at),
          },
          {
            key: 'why',
            label: '原因',
            long: true,
            width: 90,
            grow: 0,
            render: (r) => refs(r.why),
            searchText: (r) => r.why,
          },
          { key: 'text', label: '筆記內容', long: true, width: 140, grow: 0 },
          { key: 'state', label: '結果' },
        ]}
      />
    </div>
  );
}

// A 檢查筆記 summary in English: four states with counts. On a phone the row scrolls; the
// selected state scrolls into view.
function Summary() {
  const many = [...CHECKS.map((c) => ({ ...c, state: c.ok ? 'match' : 'wrong' })), ...CHECKS.map((c) => ({ ...c, state: 'review' }))].map((c, i) => ({
    ...c,
    id: 'S' + i,
  }));
  return (
    <div style={{ padding: '0 20px 20px', maxWidth: 600 }}>
      <UI.DataTable
        caption="Check notes"
        rows={many}
        urlSync={false}
        search={false}
        unit={(n) => (n === 1 ? 'item' : 'items')}
        summary={{
          key: 'state',
          label: 'Filter by result',
          items: [
            { value: 'wrong', label: 'Wrong' },
            { value: 'review', label: 'To review' },
            { value: 'match', label: 'Matches' },
            { value: 'indirect', label: 'Indirect' },
          ],
        }}
        columns={[
          { key: 'fn', label: 'Function', width: 128, mono: true },
          { key: 'note', label: 'Note', long: true, width: 160 },
        ]}
      />
    </div>
  );
}

// headerCheck: a column of checkboxes with a three-state check in its heading; a name field filling its cell.
function Levels() {
  const [rows, setRows] = React.useState([
    { id: 'L0', level: 0, on: true, name: '1F', zones: 12, area: 820.5 },
    { id: 'L1', level: 3.6, on: true, name: '2F', zones: 18, area: 790 },
    { id: 'L2', level: 7.2, on: false, name: '', zones: 18, area: 790 },
    { id: 'L3', level: 10.8, on: true, name: 'RF', zones: 3, area: 120.25 },
  ]);
  const n = rows.filter((r) => r.on).length;
  const all = n === rows.length;
  const set = (id: string, patch: { on?: boolean; name?: string }) => setRows(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  return (
    <div style={{ padding: '0 20px 20px', maxWidth: 760 }}>
      <UI.DataTable
        caption="層清單"
        rows={rows}
        urlSync={false}
        toolbar={false}
        columns={[
          { key: 'level', label: '高度', numeric: true, unit: 'm', decimals: 1 },
          {
            key: 'on',
            label: '建立',
            sortable: false,
            headerCheck: {
              checked: all ? true : n ? 'mixed' : false,
              label: '全部建立（已勾 ' + n + ' 層，共 ' + rows.length + ' 層）',
              onChange: (v) => setRows(rows.map((r) => ({ ...r, on: v }))),
            },
            render: (r) => <UI.Checkbox checked={r.on} aria-label={'建立 ' + r.level + ' m'} onChange={(v) => set(r.id, { on: v })} />,
          },
          {
            key: 'name',
            label: '名稱',
            sortable: false,
            render: (r) => <UI.TextField label="名稱" hideLabel value={r.name} placeholder="例如 3F" onChange={(v) => set(r.id, { name: v })} />,
          },
          { key: 'zones', label: '區域數', numeric: true },
          { key: 'area', label: '面積', numeric: true, unit: '平方公尺', decimals: 1 },
        ]}
      />
    </div>
  );
}

export type Zone = { id: string; name: string; group: string | null; temp: number | null; rh: number | null };
export const ZONES: Zone[] = [
  { id: 'n1', name: '北列 1', group: '北側機櫃列', temp: 23.4, rh: 48 },
  { id: 'n2', name: '北列 2', group: '北側機櫃列', temp: 24.1, rh: 47 },
  { id: 'n3', name: '北列 3', group: '北側機櫃列', temp: 26.2, rh: 46 },
  { id: 's1', name: '南列 1', group: '南側機櫃列', temp: 23, rh: 49 },
  { id: 's2', name: '南列 2', group: '南側機櫃列', temp: 28.6, rh: 48 },
  { id: 's3', name: '南列 3', group: '南側機櫃列', temp: 26.4, rh: 47 },
  { id: 'm1', name: '監控室', group: null, temp: null, rh: null },
  { id: 'a1', name: '走道', group: '次要區域', temp: 24.8, rh: 52 },
  { id: 'a2', name: '大廳', group: '次要區域', temp: 23, rh: 55 },
];
const zoneNote = (rows: Zone[]) => {
  const over = rows.filter((r) => (r.temp ?? 0) >= 28).length;
  const near = rows.filter((r) => (r.temp ?? 0) >= 26).length - over;
  if (!over && !near) return null;
  return { tone: over ? ('danger' as const) : ('warning' as const), text: [over && `${over} 區超過上限`, near && `${near} 區注意`].filter(Boolean).join('，') };
};

// groupBy: rows under headings, one row selected (value, onChange), 32 px rows for a side panel.
export function Zones({ header, density = 'compact' }: { header?: 'plain' | 'band'; density?: 'comfortable' | 'compact' }) {
  const [zone, setZone] = React.useState('n1');
  return (
    <UI.DataTable<Zone>
      label="各區環境"
      rows={ZONES}
      urlSync={false}
      toolbar={false}
      unit="區"
      density={density}
      value={zone}
      onChange={setZone}
      groupBy={{ key: 'group', header, defaultClosed: ['次要區域'], note: zoneNote }}
      columns={[
        { key: 'name', label: '區域', width: 120 },
        { key: 'temp', label: '溫度', numeric: true, unit: '°C', decimals: 1 },
        { key: 'rh', label: '濕度', numeric: true, unit: '%' },
      ]}
    />
  );
}

// cards={false} narrower than its columns: it scrolls, and the line under it names the columns not fully shown.
const SENSORS = [
  { id: 'n1', name: '北列 1', temp: 23.4, rh: 48, co: 517, kw: 12.1, fan: 1180 },
  { id: 'n2', name: '北列 2', temp: 24.1, rh: 47, co: 542, kw: 18.6, fan: 1391 },
  { id: 's1', name: '南列 1', temp: 28.6, rh: 49, co: 634, kw: 15.1, fan: 2024 },
];
export function Sensors() {
  return (
    <UI.DataTable
      label="感測器"
      rows={SENSORS}
      urlSync={false}
      toolbar={false}
      cards={false}
      stickyFirst
      density="compact"
      columns={[
        { key: 'name', label: '區域', width: 100 },
        { key: 'temp', label: '溫度', numeric: true, unit: '°C', decimals: 1 },
        { key: 'rh', label: '濕度', numeric: true, unit: '%' },
        { key: 'co', label: '二氧化碳', numeric: true, unit: 'ppm' },
        { key: 'kw', label: '用電', numeric: true, unit: 'kW', decimals: 1 },
        { key: 'fan', label: '風扇', numeric: true, unit: 'rpm' },
      ]}
    />
  );
}

export default function Preview() {
  return (
    <div>
      <Jobs />
      <D />
      <Long />
      <LongLinks />
      <Summary />
      <Levels />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, padding: '0 20px 20px' }}>
        <div style={{ flex: '0 1 400px', minWidth: 0 }}>
          <Zones />
        </div>
        <div style={{ flex: '0 1 400px', minWidth: 0 }}>
          <Zones header="band" />
        </div>
        <div style={{ flex: '0 1 400px', minWidth: 0 }}>
          <Sensors />
        </div>
      </div>
    </div>
  );
}

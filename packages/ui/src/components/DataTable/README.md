# DataTable

## 用法

資料表格，有排序、勾選、篩選和頁碼；只給欄位就有合適的欄寬、工具列和列的狀態。不用原生 `<table>`。檔案和階層用 TreeList；一個項目的欄位用 DetailList。

```tsx
type Import = {
  id: string;
  name: string;
  status: BadgeStatus;
  source: string;
  secs: number;
  records: number;
  created: string;
  error?: string;
  progress?: string;
};

// 欄位寫在元件外面（或 useMemo）：每次渲染同一個陣列。
const columns: DataTableColumn<Import>[] = [
  { key: 'name', label: '檔案', secondary: (r) => r.error ?? r.progress },
  { key: 'status', label: '狀態', mobile: 'status', render: (r) => <Badge status={r.status} />, searchText: (r) => statusLabel[r.status] },
  { key: 'source', label: '來源' },
  { key: 'secs', label: '耗時', format: 'duration' },
  { key: 'records', label: '筆數', numeric: true, unit: '筆' },
  { key: 'created', label: '建立時間', format: 'relative' },
];

<Card padding={false}>
  <DataTable<Import>
    label="匯入紀錄"
    rows={imports ?? []}
    loading={!imports}
    rowHref={(r) => `/imports/${r.id}`}
    summary={{
      key: 'status',
      items: [
        { value: 'fail', label: '失敗' },
        { value: 'doing', label: '進行中' },
        { value: 'done', label: '完成' },
      ],
    }}
    action={
      <Button variant="primary" icon="plus" onClick={create}>
        新增
      </Button>
    }
    filters={[{ key: 'source', label: '來源' }]}
    bulkActions={(ids, clear) => <Button onClick={() => retry(ids).then(clear)}>重試</Button>}
    rowActions={(r) =>
      r.status === 'fail' ? <IconButton variant="quiet" label={`重試 ${r.name}`} icon="arrows-clockwise" onClick={() => retry([r.id])} /> : null
    }
    columns={columns}
  />
</Card>;
```

預設就有：主要文字欄占剩下的寬度、其他欄貼合內容；一列工具列（左邊摘要分段和搜尋，右邊是篩選、排序、放大、設定的圖示和寫字的 `action`；放不下時摘要自己一列）；手機上變成卡片清單。

- 清單頁的「新增」（一個 `primary`）給 `action`，在工具列最右端；Card 的 `title`、`label` 怎麼給見 guidelines 的「常見頁面」。`action` 的字用短的動詞（「新增」，不寫「新增手動帳戶」）：表格寬度小於 480 px 時工具列只有一列、不換行，長字會把按鈕擠出畫面；要說是什麼，寫在頁面標題或 `label`。
- 主要的文字欄放第一欄：它占剩下的寬度，也是手機卡片的標題和列的名稱。每列給 `id`。
- 窄的地方自動變卡片：表格自己的寬度小於 960 px、又放不下各欄的最小寬度時（設定頁、側邊面板），和手機一樣每列一張卡片；看的是表格的寬度，不是螢幕。不用自己判斷寬度或另外做手機版。
- 數字給 `numeric: true` 加 `unit`（傳數字 `1234`，不傳 `'1,234 筆'`）；金額用 `format: 'money'`；長度（秒）用 `format: 'duration'`；日期用 `format: 'date' | 'dateTime' | 'relative'`。ID、代碼、雜湊和路徑的欄位給 `mono: true`。
- 手機卡片想把日期、代號、數量併成標題下的一行、桌面仍是各自的欄時：標題欄給 `phoneSecondary: (r) => <InfoLine items={[…]} />`，那幾欄給 `mobile: 'hide'`。`phoneSecondary` 在卡片上取代 `secondary`（不是多一行），在桌面不顯示，也不讓列變高；它重複了卡片上另一個欄位時，開發時警告。
- 漲跌和收支的欄加 `sign`：`'market'` 用市場色和實心箭頭圖示，`'money'` 用收入、支出色；正數自動加「+」。
- 失敗的列：原因寫在 `secondary`（第二行），「重試」放 `rowActions`，有 `bulkActions` 時也放一個。進行中的列：`doing` 的 Badge，進度文字（「匯入中 42%」）寫在 `secondary`，格子裡不放 ProgressBar。
- 列的短細節（測資的預期與實際輸出、錯誤摘要）給 `details={(r) => [{ label, value }]}`：列前面有展開箭頭，點列或箭頭在列下方展開「欄名｜內容」，可以同時開多列；卡片上是「顯示細節」。沒有細節的列回傳 `null`。長的內容（整份輸出）開在 Drawer。
- `rowActions` 最多 2 個 IconButton，不占一欄（滑過列時出現在右端）；更多操作由頁面自己放進一個「⋯」`Menu`（第 2 個按鈕的位置）。有自己頁面的列給 `rowHref`，不另加「開啟」按鈕。
- 一欄勾選框（每列一個 `Checkbox`，`aria-label` 寫是哪一列）要一次全勾、全取消時給那一欄 `headerCheck: { checked: true | false | 'mixed', onChange, label }`：欄名靠左，三態勾選框在標題右端，各列的勾選框在它正下方；`label`（「全部建立（已勾 14 層，共 15 層）」）是讀屏名稱和滑過的提示，拖曳或用方向鍵調欄寬時，最窄停在欄名、12 px 和勾選框都放得下的寬度（欄名不截斷）。卡片版面沒有表頭：卡片清單最上面是灰底的標題列（和表格的表頭同色、下緣同一條深色線），每個 `headerCheck` 欄一行（`label` 在左、勾選框在右），卡片裡這一欄的勾選框靠卡片右緣，和上方那一行、輸入框的右緣對齊。點它不排序；全勾或全取消由你決定：建議有未勾就全勾、全勾時全取消，停用的列不算，有搜尋或篩選時作用於符合的每一列。和 `bulkActions`（勾選列做批次操作）不同。
- 載入中給 `loading`：工具列和表頭留著，列的位置是和欄位同形狀的 Skeleton（列數是每頁筆數，最多 10 列），不另外放一塊 Skeleton。
- 排行榜（分數、名次）：分數欄給 `standing: true` 加 `better: 'higher' | 'lower'`，表格給 `place`、`isMine`，資料一直更新時給 `holdOrder`。見下面的「排行榜」。
- 同一個條件只放一個地方：狀態用 `summary` 時，`filters` 和 `views` 不再篩選同一欄（開發時 console 會警告）。

## 參考

- `summary={{ key, items: [{ value, label }] }}`：工具列最前面的摘要分段，「全部」加各狀態和筆數（單位只念不寫），點了只看那一種。要處理的狀態放在「全部」後面。
- `filters={[{ key, label, type: 'list' | 'range' }]}`：「篩選」彈出框，勾選即生效；條件列在工具列下方，可逐一移除。`list` 的選項沒給時從資料取出；`range` 用 `scale`、`unitLabel` 換輸入單位。選項互斥時 `multiple: false`。
- `rows` 只是已經載入的一部分時給 `partial`：筆數寫「已載入 200 筆」，不寫「共 200 筆」。
- 搜尋：預設搜尋所有欄位，按「/」移到搜尋框；`search.keys` 限定欄位，`render` 的欄位給 `searchText`；`search: false` 拿掉搜尋框。筆數：有 `summary` 時「全部 24」已經是筆數，工具列只在搜尋或篩選後顯示「10 / 24 筆」；沒有 `summary` 時一頁內的表格顯示「24 筆」，有頁碼時由下方的「第 1–10 筆，共 24 筆」說。螢幕閱讀器一律念得到筆數。每一處筆數的單位是 `unit`（預設「筆」）。
- `toolbar={false}`：沒有工具列，給 3 到 5 列、不需要搜尋和篩選的小表格；點欄位標題仍可排序。
- 排序：點欄位標題，Shift＋點加成下一層；`defaultSort`、`maxSort`，`sortValue` 給排序用的值，沒有值的列兩個方向都排最後，`sortable: false` 不能排序。
- `bulkActions={(ids, clear) => …}`：每列有勾選框，勾選後表格上方出現「已選 n 筆」和批次按鈕；看不到的列自動取消勾選；手機卡片沒有表頭，「全選」放在這一列的最前面，和列的勾選框同一欄。
- 使用者要自己排順序的清單（套用順序由上而下的規則）給 `onReorder={(rows, { row, from, to }) => setRows(rows)}`：每列第一格開頭有拖曳把手（滑過、聚焦時出現，觸控螢幕一直顯示，位置一直保留），拖曳或鍵盤（Tab 到把手，空白鍵拿起，↑ ↓ 移動，空白鍵放下，Esc 取消）調整順序。有 `onReorder` 時沒有依欄位排序（沒有「排序」按鈕，欄標題不能點來排序）；不和 `defaultSort`、`sortable: true` 一起用。
- `rowHref={(row) => url}`：整列是連結（中鍵、Ctrl＋點開新分頁）；SPA 另給 `onRowOpen` 推路由；只給 `onRowOpen` 編譯不過（列沒有連結就點不開），用 Drawer 編輯時 `rowHref` 給 `?id=…` 這種網址。第一欄的 `render` 裡不再放連結。
- 分組：`groupBy={{ key: 'group' }}`，見下面的「分組」。
- 選取一列（和地圖、細節面板連動）：`value`（列的 `id`）加 `onChange={(id, row) => …}`，點列或在第一格按 Enter 選取。`value` 從外面改變時，表格只在自己的框裡捲到那一列，不捲頁面、不移動焦點。選取會打開對話框或抽屜時加 `rowPopup="dialog"`，螢幕閱讀器才知道。不和 `rowHref` 一起用；要勾選多列時用 `bulkActions`。
- `density="compact"`：列高 32 px、數值左右各 6 px、排序箭頭不占欄寬；表格窄於 640 px 時欄名也是 6 px，欄寬不能拖曳，用在側欄或資訊密集的畫面；觸控螢幕仍是一般的列高和欄寬。預設 48 px。側欄放不下時，第一欄給 `width`（主要欄預設至少 120 px）。
- `fill`：高度填滿容器剩下的空間（容器是直排 flex，或自己有高度；直排 flex 沒有固定高度時依內容高，放不下才縮；放在 Card 裡時高度給 Card），列在框裡捲動；沒給時框最高 560 px。
- `scrollRef`：捲動的框。每一列的 `data-rid` 是列的 `id`，頁面要自己讀捲動位置時用這兩個。
- `totals={{ amount: 'sum', rate: 'avg' }}`：合計列，有金額或數量要加總時才開（看情況）。`stickyFirst`：欄位多、常橫向捲動時固定第一欄（看情況）。`views`：幾組固定的看法（「我負責的」）時才開（看情況）。
- 對齊：欄位標題一律靠左、一行；數字靠右，文字靠左；只有勾選框的欄，勾選框在格子正中間（有 `headerCheck` 時靠右，和標題的勾選框對齊）；格子裡的 TextField、Select 填滿欄寬。
- 欄位：`hidden: true` 一開始不顯示（工具列設定圖示的「欄位」可以打開）；`width` 只是最小寬度；`grow` 改變分剩下寬度的份數；`long: true` 的長文字截斷並可展開；`fullText` 給縮短的格子完整文字；`currency`、`decimals` 調整格式。
- 卡片版面：手機（小於 600 px），以及表格自己的寬度小於 960 px 又放不下各欄最小寬度時（設定頁、側邊面板裡的表格），每列一張卡片；看的是表格的寬度，不是螢幕。主要文字欄最小 200 px。960 px 以上放不下時照舊左右捲動。卡片版面裡，第一欄是標題；第一欄是 `mono` 的 ID、數字、日期或有 `mobile` 位置時，改用主要欄（再沒有就用第一個沒有 `mobile` 的欄），原本的第一欄變成一行欄位；要指定時給那一欄 `mobile: 'title'`。`mobile: 'status'` 的欄在標題右邊（只有值，它的 `secondary` 留給桌面），`mobile: 'hide'` 不顯示，其他欄「欄名｜值」一行一欄。`rowActions` 只有一個按鈕（「⋯」）時在標題那一行的最右邊，兩個以上時在卡片最下面一行。
- 記住讀者的選擇：`storageKey` 把拖出的欄寬和顯示的欄位存在 localStorage（拖寬一欄時，右邊的主要欄和 `long` 欄讓出空間，表格保持填滿）。換成另一份資料時給新的 `resetKey`；搜尋（`?q=…`）、篩選和排序寫進網址，重新整理或分享連結時保留；同一頁有兩個表格時各給一個 `urlKey`（沒給時開發時警告），`urlSync={false}` 不讀也不寫網址。
- `emptyText`：搜尋或篩選後沒有結果的一句話（預設「沒有符合的資料」）。完全沒有資料時用 EmptyState，見 guidelines。
- 工具列的圖示滑過時顯示名稱；使用中的篩選和排序變成主色並寫數量。「»」收起沒在用的工具，留下使用中的、設定和 `action`（有 `storageKey` 時記住）。
- 放大表格（`zoom`，圖示）和設定選單裡的複製成 Markdown（`copy`，給函式 `(rows) => string` 時用自己的文字；`onCopyError`）預設開；`columnMenu={false}` 拿掉「欄位」。
- 不放在 Card 裡、直接放在頁面上的表格用 `caption` 當標題。

## 分組

```tsx
<DataTable
  value={zone}
  onChange={setZone}
  density="compact"
  unit="區"
  groupBy={{
    key: 'group',
    order: ['北側機櫃列', '南側機櫃列'],
    defaultClosed: ['次要區域'],
    note: (rows) => (rows.some((r) => r.temp > 28) ? { tone: 'danger', text: '有區域超過上限' } : null),
  }}
  …
/>
```

- `header`：`'plain'`（預設）是一行灰色小字，只有列在 `defaultClosed` 的組可以收合；`'band'` 是灰底列，每一組都能收合。
- 組的順序是 `order`，沒列到的照在 `rows` 裡出現的順序，不隨排序改變；點欄名只在組內排序。沒有組的列排在最後，標題「未分組」（在 `defaultClosed` 和 `closed` 裡是 `''`）；所有列都沒有組時不出現標題。
- `note`：標題右邊的警告圖示加文字，收合時也看得到。表格不會自己展開有問題的組。
- 收合狀態由頁面控制時給 `closed` 加 `onClosedChange`。搜尋或篩選時每一組先展開，這時的收合不算進 `closed`，清除條件後恢復。選取的列（`value`）換到收合的組裡時，那一組展開。
- 有分組時不分頁、沒有斑馬紋，`place` 在每一組裡各自編號，不能用 `onReorder`。

## 排行榜

- `place`：最前面加「名次」欄（字串換欄名），排序的欄沒有值的列寫「-」。欄位 `better`：點標題第一下把好的排前面，`'lower'` 的欄名後面會寫「越低越好」。`standing: true`（要有 `better`）：長條、數字、單位、「#名次」每列對齊，同分同名次。數字要照 server 給的文字顯示時（4 位有效數字）給 `valueText: (r) => r.text`，排序和名次仍用數字。
- `isMine`：讀者的列左邊 accent 線、第一格「你」（`mineLabel`），捲出畫面時貼在表格底部。
- `holdOrder`：資料更新時列不跳，改變的格子閃一下，會移動的列寫 ↑n / ↓n，按工具列的「重新排序」才重排。`sort`、`onSortChange` 由頁面控制排序。
- `cards={false}`：窄的地方不變卡片，改成較密的表格左右捲動。

放不下時表格左右捲動，下面一行寫兩邊沒有完整顯示的欄（「右邊還有 2 欄：用電 kW、風扇 rpm」）和往左、往右的箭頭按鈕，每按一次多看一欄；不用自己寫提示。`stickyFirst` 讓第一欄留著，才知道每個數字是哪一列的；其他欄都是數字時，打開就剛好排滿整欄，數字欄能一樣寬又不少露一欄時，捲動也停在整欄。其他情況，沒有完整露出的數字不畫，避免 105.5 看成 10。

外觀、欄寬計算、工具列排法、動畫與手機卡片的完整規格在 repo 的 `docs/maintaining/DataTable.md`。

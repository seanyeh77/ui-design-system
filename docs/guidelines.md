# 前端設計系統：核心規則

每一頁都適用的規則。元件自己的規則在該元件 README 的「用法」（`ui docs <Name>`）；頁面有下列主題時再讀：

| 檔案 | 什麼時候讀 |
|---|---|
| [layout.md](layout.md) | 自己排頁面外框、導覽、搜尋、第一次使用的導覽 |
| [forms.md](forms.md) | 表單 |
| [data.md](data.md) | 表格、結果清單、檔案清單、KPI、圖表 |
| [monitoring.md](monitoring.md) | 全螢幕常駐的監控畫面 |
| [code.md](code.md) | 閱讀程式碼的工具：程式碼、架構圖、文件 |
| [theme.md](theme.md) | token 對照、主題與強調色、Slidev 教材主題 |
| [motion.md](motion.md) | 自己做動畫 |

## 外觀

- 淺色是月光石：偏冷的淺灰底（`#f1f3f7`），卡片亮一級（`#fafbfd`），不用純白。深色是黑曜石：帶一點冷色的近黑底（`#0b0c10`），卡片亮一級（`#13141a`），不用純黑，卡片和浮層另有 1 px 框線；主題有自動（跟隨系統）、淺色、深色。強調色預設 `#2457d6`，使用者可以自訂；中量使用：主要按鈕、連結、圖示、標籤與選取狀態。
- 頁面的區塊：Page、Grid 裡的 `Card` 在每個寬度都在頁面底色上。600 px 以上有一圈 1 px `line` 圓角框、沒有陰影；`columns={[2, 1]}` 的窄欄沒有框。手機沒有框，上下內距減半。線只用在兩個同類區塊之間：第一塊上方、搜尋框和 KPI 下面都不加線，自己也不要加。線要和區塊或表格同寬，表格在卡片最後時不再加底線，不替單一數字各畫一段：卡片裡並排的數字用 `StatList`，只靠間距分開。KPI 是卡片（陰影），手機（600 px 以下）在 Grid 裡兩張一排；Alert、DangerZone、SettingsSection 在手機改成貼齊螢幕左右的區段，中間 8 px 的頁面底色。同一種區塊在每個寬度底色相同。卡片裡不放卡片：區塊裡再分區用 `surface-sub` 底色或分隔線。手機的第一屏至少一半是內容（`ui check` 在 390 px 量 AppShell、ConsoleLayout 的頁面，外距、內距和間距算空白）：最重要的內容放最上面。
- 自己的 CSS 只用 token（`var(--surface)`、`var(--space-4)`；Tailwind 用 `bg-surface`、`text-ink-muted`），不用 Tailwind 內建的顏色、圓角和陰影。強調色的文字讀 `accent-text`，不讀 `accent`。
- 密度（`setDensity`，見 [theme.md](theme.md)）：區塊內距 `card-padding`、區塊間距 `block-gap`、標題到內容 `title-gap` 一起變；標準 16／24／8 px，緊湊 12／16／4，寬鬆 24／32／12，手機區塊間距一律 8 px。`Grid` 左右兩欄之間至少 24 px，不跟著密度縮小。預設依裝置：觸控標準、滑鼠緊湊。圓角 `radius-xs` 6 px 到 `radius-lg` 16 px，直線連續彎進圓角；框裡的框和外框同一個圓心（寫法見 [theme.md](theme.md)）。

## 字體與圖示

- Inter 加思源黑體；Geist Mono 只用在數字、程式碼、路徑和 ID，不用在中文句子或整行說明。
- 內文 16 px、行高 1.65、標題字重 700。介面標題（頁面、卡片、對話框）、按鈕、分頁、表頭不換行（PageHeader 的標題在手機上最多兩行）；Markdown 文件內容裡的標題可以換行。內文一種大小，次要文字小一級，不為單一列另設字級。表格數字等寬並靠右。
- 圖示 Phosphor Regular，選中時換實心加強調色（側邊欄的選中不用強調色，是灰底）；按鈕、表格、輸入框裡 20 px，側邊欄與底部分頁列 22 px，選單與小標記 16 px。名稱用 `ui docs icons` 查。
- 沒有 logo 時用文字名稱加一個 `accent` 色方塊（AppShell 的 `brand` 會自己做）。

## 控制項

- 不用原生 `<select>`、`<table>`、`<input>`、`<textarea>`、`<button>`、`<a>`、勾選框：用 Select、DataTable、TextField、TextArea、Button、Link、Checkbox。
- 按鈕的層級（`primary`、`secondary`、`quiet`、`danger`）和危險動作的確認寫在 Button 的用法（`ui docs Button`）。只有圖示的按鈕用 `IconButton`，一定有 `label`。
- 有文字的按鈕預設不加圖示（「更新」「儲存」「取消」）；圖示能更快認出來時才加（新增的加號、下載、外部連結）。同一排按鈕、同一個選單的項目，圖示全部都有或全部都沒有；一排裡的 `primary` 靠顏色區分，不靠圖示。
- 按鈕、輸入框、下拉選單一律 40 px 高，手機也一樣；觸控點擊範圍至少 48 × 48 px（按鈕外圍自動擴大），輸入框、句子裡的連結和名詞說明例外。
- 鍵盤焦點一律是 2 px `focus` 外框；錯誤是紅框加圖示加原因；停用灰底灰字。
- 浮層：要使用者決定用 Dialog，編輯一筆資料用 Drawer，按鈕旁的少量設定用 Popover，更多操作用 Menu，短提示用 Tooltip。開關一律是 `open`、`defaultOpen`、`onOpenChange`。
- 值一律是 `value` 加 `onChange(value)`；欄位都有 `label`（看不到時加 `hideLabel`）；從清單選的元件用 `options`。

## 版面

- Dashboard 類用 `AppShell`；監控畫面用 `ConsoleLayout`；程式碼工具用 `Workbench`；展示類（產品介紹、說明網站）只用頂部導覽，見 [layout.md](layout.md)。
- 內容滿版，`Page` 上下排區塊，`Grid` 排卡片；多張卡片上下排一律用 Page（Grid 的一欄放一個 Page），不自己包 `div` 加 `gap` 或 `margin`，區塊之間才都是 `block-gap`；同一排卡片的按鈕和資訊放 Card 的 `footer`（固定在卡片底部），高度才會一致；主卡旁邊一疊小卡用 `Grid columns={[2, 1]} align="stretch"`，小卡平分高度、兩欄底部對齊。`Grid` 排卡片：等寬 `columns={3}`，不等寬給比例 `columns={[2, 1]}`（主要內容加側欄）。每個區塊一張 `Card`。
- 頁面標題只出現一次：清單頁、Dashboard、設定頁寫在頂部列（AppShell `title`）；詳細頁是那筆資料的名稱，寫在 `PageHeader`，AppShell 不給 `title`。麵包屑放在內容最上方（`Breadcrumb`），不放頂部列。
- 斷點：手機小於 600 px、平板 600 到 959 px、桌面 960 px 以上（大螢幕 1280 px 以上）。AppShell 的導覽另以 1024 px 為界：600 到 1024 px（含 1024 px）改成導覽抽屜，大於 1024 px 有側邊欄，小於 600 px 改成底部分頁列。手機上長文字靠左。

## 選元件看用途

一頁一種結構（不同時用分頁列和步驟流程這類兩套導覽），但每個區塊用符合它用途的元件，不為了看起來一致全部用同一種：

| 用途 | 用 |
|---|---|
| 現在在哪裡 | `Breadcrumb` |
| 依序的階段、整體進度 | `Stepper`，不用收合 |
| 要完成的事、一組檢查 | `Checklist`（每列 Badge，每組和全部有通過數） |
| 很多筆結果、比較數值 | `DataTable` |
| 一筆的細節 | `Drawer`（長內容不在列內展開） |
| 選一個功能、少數幾個關鍵數字 | `Card`、`KpiCard`；一張卡片裡並排幾個數字用 `StatList` |
| 同一件工作的不同檢視 | `Tabs`，每個分頁一個職責 |
| 整站的導覽 | 側邊欄（`AppShell`）；去別的地方用 `Link` |
| 登入的人（名稱、角色、登出） | `AppShell` 的 `account`（側邊欄底部） |
| 主要動作 | `Button variant="primary"`，不用展開就看得到 |
| 狀態 | `Badge`，有文字 |

- 預設把內容直接列出來：使用者一次只做其中一件事、每塊都大、各塊平行沒有順序，三個都成立才用 `Tabs`（細節見 Tabs 的「什麼時候用分頁」）。
- `Section` 收合只用來藏次要、很少看的資訊（常見問題、進階設定、規格、過去的紀錄、補充說明），不收合流程、待辦或主要內容，也不當頁面導覽。
- 重要資訊不用點就看得到；每個畫面看得出使用者在哪裡、下一步做什麼；每個主要區塊有明確的動作；層級清楚（頁面標題、步驟標題、待辦列、補充資訊），不是每塊一樣重。

## 常見頁面

- 清單頁：清單放在一張 `Card`（`padding={false}`，不給 `title`：標題已在頂部列，DataTable 給同字的 `label`）。主要操作「新增」給 DataTable 的 `action`，在工具列右端，不放 Card 標題列、不放側邊欄。筆數由 DataTable 顯示，標題旁不寫。一頁有好幾個區塊時（Dashboard、詳細頁），表格的 Card 才給 `title`。
- 詳細頁：`Breadcrumb`、`PageHeader`（名稱、狀態、一行資訊、一個 `primary`、其他操作），下面 `Grid columns={[2, 1]}`。
- Dashboard：最上方是「現在要處理的事」，視覺最重：每項有狀態 `Badge`、優先順序、一行影響和處理的按鈕；接著一排 `KpiCard` 當摘要，下面圖表和小表格各一張 Card。主要動作用按鈕，不用一堆藍色文字連結；不是每個區塊都要做成卡片。期間選擇（`DateRangePicker` 加 `hideLabel`，或「今天／7 天／30 天」的 SegmentedControl）放在內容最上方、第一排卡片之前，不放頂部列；整頁都是示範值時給 AppShell `tags={<Tag icon="info">示範資料</Tag>}`。
- 設定頁：`SettingsLayout` 放在 AppShell 裡，標題給 AppShell（`title="設定"`），SettingsLayout 不給 `title`；改完自動儲存（存檔時機見 SettingsLayout）。
- 表單頁（新增、編輯一整頁）：整份表單一張 Card，欄位用 `FormGrid`（一欄到底），按鈕給它的 `actions`，在表單最下方靠右，`primary`（「建立」「儲存」）在最右，「取消」`secondary` 在它左邊。編輯一筆資料而不離開清單用 Drawer。

## 狀態與回饋

- 狀態（進度、結果、連線）用 `Badge`，圓點加文字，只有要處理的狀態醒目：已啟用 `tone="success"`、已停用和已取消 `status="closed"`、在線 `online`、離線 `offline`。「這是什麼」的分類用 `Tag`，一律灰色。
- 載入：立即顯示和內容同大小的 `Skeleton`（KPI、圖表各一塊；表格給 DataTable `loading`，工具列和表頭留著），不用轉圈。載入失敗：在那個區塊的位置放 `Alert tone="danger"`，寫原因，動作「重試」。
- 空清單：還沒有任何資料時，Card 裡放 `EmptyState`（下一步怎麼開始，「新增」放在它的 `action`）取代 DataTable；搜尋或篩選後沒有結果時，DataTable 自己顯示一句 `emptyText`，工具列留著。
- 使用者操作後才出現的提示、按鈕和錯誤，不能推動正在操作的內容：放在一直都在的位置（狀態列、停用的按鈕），或用不佔版面的 Toast。使用者自己點開的內容（展開、顯示更多）不算。
- 操作完成：`toast('已儲存')`；能復原時附「復原」。顯示時間、復原和放 Toaster 的位置寫在 Toast 的用法（`ui docs Toast`）。要一直顯示的提示用 Alert。

## 格式

- 日期 `2026/11/04（三）`，年份一律顯示，加星期；資料以某個時區為準時啟動時 `setTimeZone('Asia/Taipei')`，只有日期的值傳 `'2026-11-30'` 字串，不用 `new Date('2026-11-30')`；時間 24 小時制，接在「）」後面不加空格（`2026/11/04（三）13:00`）；一週內用相對時間（「2 小時前」，`RelativeTime` 會自己更新）。
- 金額 `NT$ 1,280`；負數用減號「−」（U+2212，`−NT$ 1,280`、`−0.2 °C`，`format` 會自己換），複製出去的文字換回「-」（`plainMinus`）；小數依單位（金額 0、百分比 1、容量 1 位）；大數字只有 KPI 卡片和圖表的軸縮寫（萬、億）。
- 數字是數字：表格給 `numeric` 加 `unit`、時間長度 `format: 'duration'`，不寫成「46 分」這種字串。檔案大小、時間長度用 `format.fileSize()`、`format.duration()`。
- 日期和數字經過 `format`。介面文字直接寫繁體中文；頁面要支援好幾種語言時才經過 `t()`（和 `setLocale`、`addMessages` 一起從 `@seanyeh77/ui` 匯入）。
- 不用特殊字元：凡是可以用一般文字、數字、ASCII 標點或圖示取代的字元都不用（⚠ ▲ ▼ ✓ → ≤ ≥ × ± · ・ — – … › ⌘、表情符號）。警示、趨勢、完成用 Phosphor 圖示加文字；範圍寫「9 至 17 點」（「–」一律換成「至」或「到」），「≤ 30」寫「30 以下」；並列的「·」「・」換成「、」或逗號；沒有值寫「-」或「無資料」；分隔用逗號或 `InfoLine`（它畫圓點）；Mac 的按鍵寫 Cmd、Option。可以用：中文全形標點、單位符號 ° % ‰ 和 µs（微秒，`12 µs`）、畫面上數字的減號「−」（複製出去是「-」）。`ui/no-special-chars` 和 `ui check` 會擋。
- 畫面上不顯示內部代碼（`s3`、`s1.ssh_reachable`、`j_01M8…` 這類 id）：寫名稱（階段和檢查的標題、暱稱、「12/01 19:49 的評測」「12/01 發布」）。代碼留在網址和程式裡，管理者用選單裡的「複製 ID」；表單請人輸入名稱，id 由程式產生。
- 句子裡的程式碼、路徑和 ID 用 `InlineCode`；含反引號的整段文字用 `CodeText`。元件收字串的說明、提示、錯誤和內文也把反引號裡的文字顯示成行內程式碼。路徑、行號、ID 這類指向某處的文字都是連結。
- AI 寫的句子、段落、清單項目或表格格子，最後加 `AiMark`「AI 撰寫」。

## 文字語氣

- 按鈕只用動詞（「儲存」、「刪除」），不寫「確定」。錯誤訊息寫原因加修正方式：「Email 格式不正確，例如 name@example.com」。
- 一句話講一件事，寫成「名稱：做什麼」（「Ctrl K：搜尋」）；說明最多 2 句，每句約 25 字以內。
- 畫面已經看得出來的不寫；同一件事只說一次。正式書面用語：「查看依據」，不寫「點一下看原因」。
- 標題和連結不用問句：「重看導覽」，不寫「第一次使用？重看導覽」；確認對話框的標題例外（「刪除這個專案？」）。
- 技術名詞保留常見英文，第一次出現時用 `Term` 說明；長的解釋放文件，介面上給連結。

## 無障礙

- 焦點不掉回頁面最上方：浮層關閉回到打開它的元素，換頁後呼叫 `focusMain()`；變化用 `announce(text)` 念出。
- 「跳到主要內容」、`main` landmark、`aria-current="page"` 由 AppShell 內建。
- 名稱照口語：「說明 caller」、「第 1 步，共 5 步」、「全部 26 個」；不含按鈕文字和「…」。

## 完成前檢查

執行 `npx @seanyeh77/ui-cli check <檔案或網址>`，再加 `--shots shots/` 看截圖：有元件的地方都用了元件；Geist Mono 只在數字和程式碼上；卡片一層陰影（TreeList、KpiCard、Alert、SettingsSection、DangerZone 本身就是卡片）；結果清單裡要處理的項目排在前面或能從摘要篩選。

標示「看情況」的項目不是固定規則：依情境選擇，並說明選了哪一種。

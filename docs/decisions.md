# 定案紀錄

設計畫布上每個實驗室最後選定的設定，照當時的原文記錄。寫著「看情況」的項目不是固定規則，依使用情境決定。完整的規則整理在 [設計規則](guidelines.md)。

2026 年 11 月為止的紀錄在 [archive/decisions-2026-11.md](https://github.com/seanyeh77/ui-design-system/blob/main/docs/archive/decisions-2026-11.md)；下面寫的「第 1383 行」這類行號指那個檔。

標成「AI 定的細節（待確認）」的項目：2026-12-22 為止的，A 到 K 已確認，其餘沿用、未逐項確認（見「2026-12-22 待確認清單的處理」）；之後新增的還沒確認。

## 2026-12-01 不用特殊字元

AEO 轉達使用者的指示「加一條，不可以使用特殊字元」。我直接向使用者確認範圍，使用者答（原話）：「凡是可以用一般文字、數字、ASCII 標點或圖示取代的字元，都算特殊字元，不能用。」減號：「只有顯示的要這個規則，複製出來的可以使用ASCII」，再確認為「畫面用「−」，複製用「-」」。單位：「單位符號是例外 (Recommended)」。標點：「全形標點允許，— … 不用 (Recommended)」。

- 規則寫進 guidelines；eslint `ui/no-special-chars`（error）擋 JSX 文字、屬性和 `t()` 的字串；`ui check` 檢查畫面上的文字和名稱（aria-label、title、aria-description、placeholder），程式碼不算。
- 元件：⚠ 改成 `warning` 圖示（FloorPlan、ZoneMap、Meter）；▲▼ 改成實心 `caret-up`／`caret-down`（Change、KpiCard、DataTable `sign`）；「完成 ✓」改成「完成」加 `check` 圖示（ProgressBar）；麵包屑「›」和分頁「‹ ›」改成 caret 圖示；LayerGraph 的「→」改成 `arrow-right` 圖示；排序方向的 ↑ ↓ 改成箭頭圖示；CommandPalette 的 ↑ ↓ 按鍵改成圖示。
- 分隔：InfoLine、PageHeader、ProjectSwitcher、TreeList 的「·」改成 CSS 畫的 3 px 圓點，文字和螢幕閱讀器是逗號。
- 空值「—」改「-」（DataTable、BarList、DonutChart、LineChart、`format.duration`、FloorPlan）；範圍「–」改「至」（DateRangePicker、DataTable 的範圍篩選與 chip、分頁的「第 1 至 10 筆」）；「≥／≤」改「以上／以下」；「…」拿掉（排序面板的「再依」「排序依據」），`format.path` 的省略改成 ASCII「...」；Mac 的 ⌘ 改寫 Cmd（Option）；說明文字裡的方向鍵 ← → ↑ ↓ 改寫「左右方向鍵」「上下方向鍵」。

### AI 定的細節（待確認）

- 被擋的字元範圍：§ ± · × – — • … ‹ › 和 Unicode 的箭頭、數學運算子（減號 U+2212 除外）、雜項技術符號、幾何形狀、雜項符號、Dingbats、中點「・」、表情符號。全形中文標點、° % ‰、NT$、全形「＋」不擋。
- CSS 的 `text-overflow: ellipsis` 畫出的「…」不算（不是文字裡的字元）；開發時的英文警告訊息（console）不算畫面文字。
- 分隔圓點 3 px、左右各 0.45 em，在全形「）」後面左邊不留空。
- 空值用「-」而不是「無資料」（表格和圖表的格子窄）。

## 2026-12-01 特殊字元規則補強、StatusGlyph、ui check 自己起伺服器

AEO 升級 0.69.0 後回報（SeanYeh 同意直接提出）：lint 不檢查一般字串和 .ts 檔；①②③、全形「＝」「＋」沒被擋；元件的圖示沒有公開；FloorPlan 後放的引出膠囊會壓在先畫的引出線上；文件；`ui check` 在 file:// 下不能跑。都是規則範圍內的修正或缺陷，直接做。

### AI 定的細節（待確認）

- 判斷特殊字元改用 Unicode 分類：非 ASCII 的符號（S*）、非十進位數字（No，例如 ①）、所有非 ASCII 標點（含破折號、彎引號、全形 ％ ＃ ／），以及全形英數；白名單是中文句子的全形標點（，。、：；！？「」『』（）【】《》〈〉〔〕〖〗［］｛｝）、° ‰ ² ³ 和減號 U+2212。全形「／」「＋」「＝」「～」也擋，所以元件裡的「上一行／下一行」改成「上一行或下一行」，「Alt＋」改成「Alt 加」，「淡色＝次要區域」改成「淡色：次要區域」。
- lint：recommended 也套用到 .ts、.js；沒有 JSX 的檔案檢查所有字串（import 路徑、物件的 key、console、devWarn、Error 的訊息不算），有 JSX 的檔案檢查會顯示的字串（JSX、屬性、t()／tr()／toast()／announce() 的參數，以及 label、title、text、description、message、placeholder 等名稱的屬性），選項 `all: true` 檢查全部。設計系統自己的原始碼也用這條規則檢查。
- `StatusGlyph`：`kind` 是 `'warning'`、`'up'`、`'down'`、`'done'`（沒有 `'flat'`：持平不畫圖示，只寫字）。
- `ui check`：給檔案時從工作資料夾起暫時的 http 伺服器（檔案在工作資料夾外時用它們共同的資料夾）；`--dir DIR` 服務一個建置好的資料夾，沒有副檔名又找不到檔案的路徑回 `index.html`（單頁應用）。找不到 Playwright 的 Chromium 時依序試系統上的 Chromium、Chrome。
- FloorPlan：引出的膠囊也避開已畫好的引出線（之前只有線避開膠囊）。
- `ui check` 的伺服器只給本機：只回應 Host 是 `127.0.0.1` 或 `localhost` 加它的連接埠的請求（防 DNS rebinding），不給以「.」開頭的檔案或資料夾（`.env`、`.git`），符號連結指到資料夾外面時不跟，也不服務檔案系統的根目錄或家目錄（發布前的自動安全審查提出）。

## 2026-12-02 hpc-arena：LayerGraph 步驟狀態、LogView

hpc-arena（線上評測）的需求：LayerGraph 的每個檢查顯示狀態（等待中、執行中加進度、通過、失敗、已略過），即時更新；任何線都能有文字（「需要」）；長 id 換行；手機的版面。另要一個即時輸出的 LogView。實驗室：https://claude.ai/artifact/B8y69T9r6FnYTf9eFFb1Lw

SeanYeh 的選擇（原話）：「1B2B3B時間欄，錯誤行標紅，浮起的「回到最新」，另外流程方塊的線與線之間要有間隔，不要太密集，最好是平分」

- 1B：方框左邊 4 px 色條依狀態換色，名稱前是 Badge 的標記，名稱下一行寫狀態（執行中時加進度文字），執行中方框底部有進度條，已略過的名稱加刪除線。（其他選項：1A 名稱下一行是 Badge、1C 整個方框依狀態上色。）
- 2B：窄的時候改成直向流程，左邊一條軸，每一步寫狀態和「需要 X、Y」。（其他選項：2A 依層排成清單、2C 維持圖，左右捲動。）
- 3B 加上 3C 的時間欄與錯誤行標紅、3A 的浮起「回到最新」：LogView 一律是深色終端機。（其他選項：3A 跟著主題的灰底、3C 白底有框。）
- 線與線之間平分：同一個空隙裡橫向的線平分空隙的高度。

### AI 定的細節（待確認）

- LayerGraph 狀態：`status` 是 `waiting`、`running`、`passed`、`failed`、`skipped`，對應 Badge 的 draft、doing、done、fail、closed 標記；色條用 `accent-text`（執行中）、`success-text`、`danger-text`，等待中和已略過維持原本的 `graph-edge`；失敗的狀態字用危險色加粗。`statusText` 接在狀態後面（「執行中，第 2 次，共 3 次」），`progress` 只在 `running` 時畫。有狀態的圖每個方框都留狀態一行和進度條的高度。
- 長名稱換行是選填的 `nameLines={2}`，預設維持截斷（TA 決定「名稱先截斷」），優先在 `_ / . -` 之後斷，最多兩行。
- 任何線都能給 `label`：實線加文字，粗細照 `count`；同一段文字出現兩次以上時不加「來自 …」（那條規則只用在推測、宣告的線），所以每條「需要」都只寫「需要」。沒有 `count` 的有文字實線不讓圖例出現「次數越多線越粗」。
- 時間軸用 `timelineBelow`（px，預設 0 不切換），量的是 LayerGraph 自己的外框；「需要 …」依線的 `label` 分組，沒有 label 的寫「來自 …」；「圖／清單」切換仍在。
- 平分：每個空隙裡要轉彎的線各有一條軌道，平分空隙（MA 的標籤車道之上），至少相距 12 px，不夠時空隙加高；順序試遍（6 條以內）選交叉最少的。箭頭和上一排出去的線在同一個 x（上下對齊的方框都從中間進出）時往右移 24 px（右邊放不下往左），避免兩條線看起來接成一條。

## 2026-12-02 hpc-arena 試用的教訓：選元件看用途、不顯示內部代碼

hpc-arena 轉來 SeanYeh 審查 demo 後的決定（節錄）：關卡頁做成「了解、準備、提交、改進、下一個」的整頁 Accordion，流程、待辦、結果和導覽看起來一樣重要，要點開才看懂。規則：一頁一種結構，但每個區塊用符合用途的元件（位置用 Breadcrumb；依序的階段用 Stepper 或進度，不用 Accordion；待辦用有完成數的 Checklist；比較數值用表格；選功能用卡片；切換內容用 Tabs；去別處用導覽；主要動作是不用展開就看得到的 primary 按鈕；狀態用有文字的 Badge）；Accordion 和 Section 收合只藏次要資訊；重要資訊不用點就看得到，每個畫面說出在哪裡、下一步做什麼。畫面上不顯示內部代碼（s3、s1.ssh_reachable、j_01M8…），寫名稱，管理者用「複製 ID」，表單請人輸入名稱再產生 id。另外：fonts-tc.css 打包出約 480 個 woff2，超過某些主機的檔案數；課程文字裡的「–」「·」「・」需要固定的替換寫法；Badge 只放短狀態，進度文字放旁邊。

SeanYeh 確認（原話）：「全部寫入 (Recommended)」、「兩個都做 (Recommended)」

- 寫進 `guidelines.md` 的「選元件看用途」（表格與兩條規則）和「格式」（不顯示內部代碼、「–」換成「至」或「到」、「·」「・」換成「、」或逗號）。
- Section 的 README 加上「不適用」；Badge 的 README 加上「只放短名稱，進度寫在旁邊」。
- AGENTS.md：限制檔案數的主機只載入 `fonts-latin.css`，Noto Sans TC 改用 Google Fonts。

### AI 定的細節（待確認）

- Stepper、Checklist 還沒有：表格裡先寫「每一步都看得到的步驟清單（編號、標題、Badge）」與「每列有 Badge 的清單，加完成數」，元件做好後改成元件名稱。
- 字型的單檔做法用 Google Fonts 的 `<link>`（字重 400、500、600、700），不另外產生合併的 woff2。

## 2026-12-02 LogView 沿用 CodeView

SeanYeh（原話）：「LogView 應該參照原本的 code，的 UI，避免重複寫 code，並且要可以選擇時間或是行號，右上角的按鈕也是一樣不要顯示文字」

- LogView 用 CodeView 的外框、標題列（`ui-cv-head`、`ui-cv-title`）、行號欄（`ui-cv-num`）和只有圖示的複製按鈕；下載也是只有圖示的 IconButton。複製的狀態（打勾 2 秒、念出「已複製」）抽成共用的 `useCopied`，CodeView 和 LogView 都用它。
- 新的 `gutter`：`'time'`、`'line'`、`false`。

### AI 定的細節（待確認）

- `gutter` 的預設：有任何一行有 `at` 時是時間，否則是行號。
- LogView 仍是深底（3B）：只換顏色 token，結構和 CodeView 相同；行號不念給螢幕閱讀器。
- LogView 子代理定的細節：字級 12 px（`text-small`，和 CodeView 一樣，13 px 不在字級表上）；焦點外框是 `focus` 混 60 % 的 `log-ink`；元件裡重新定義 `ink`、`ink-muted`、`surface-sub`、`line-strong`；「回到最新」是淺色實心的膠囊（`log-ink` 底、深字、向下箭頭）；複製和下載只有輸出、不含時間；`ui check` 不檢查 LogView 和 `samp` 裡的 Markdown 樣子的文字。
- LayerGraph 的圖比外框窄時置中，改用捲動框的 `display: grid` 加 `justify-content: safe center`（原本是 `margin: 0 auto`，分檔 CSS 的比對測試讀不到正確的自動邊距）。

## 2026-12-02 SideNav 選中的頁面、Dashboard 先放要處理的事

hpc-arena 轉來 SeanYeh 審查管理頁的回饋（節錄）：收合的側邊欄圖示要在滑過和取得焦點時顯示頁面名稱；選中的頁面要有更清楚的底色，不只左邊一條細線。Dashboard 把「現在要處理的事」放最前面、視覺最重（狀態 Badge、優先順序、影響、處理按鈕），摘要用一排 KpiCard，主要操作不用一堆藍色文字連結，不要每個區塊都做成卡片。實驗室：https://claude.ai/artifact/ExkM5iA4ok7S9sdetshHv7

SeanYeh 的選擇（原話）：「B 灰底加線」、「全部寫入 (Recommended)」

- B：選中的項目整列灰底，保留左邊 3 px 強調色的線。（其他選項：A 強調色淡底加線、C 強調色膠囊沒有線。）
- 收合時的頁面名稱提示原本就有（滑過或 Tab 移到圖示時顯示），加了測試。
- `guidelines.md` 的 Dashboard 一條改成先放要處理的事，再一排 KpiCard；主要動作用按鈕；不是每個區塊都做成卡片。

### AI 定的細節（待確認）

- 灰底的值：`ink` 混 9 % 到 `surface`，比滑過的 `surface-sub` 深一點；選中的項目滑過時不變色。

## 2026-12-02 元件的分工

hpc-arena 轉來 SeanYeh 的規則（節錄）：側邊欄是整站導覽；Tabs 是同一件工作的不同檢視，每個分頁一個職責；Stepper 是有順序的流程；Table 是很多筆結果；Drawer 是一筆的細節（長內容不在列內展開）；Card 是少數幾個關鍵數字；Accordion 是次要、很少看的內容，不當頁面導覽。關卡頁改成標題、橫向 Stepper、Tabs（總覽、評測項目、評測紀錄、技術文件）、表格加右側 Drawer。

SeanYeh 確認（原話）：「寫入，長內容一律 Drawer (Recommended)」、「Stepper 先 (Recommended)」

- 併入 `guidelines.md` 的「選元件看用途」表格。
- 長的細節一律開在 Drawer：Checklist 的輸出（LogView）開在 Drawer，DataTable 的展開列只放短的細節。
- Stepper 排在 Checklist 前面：橫向（窄時改直向）、編號、狀態字（完成、目前、未開始、不適用、未解鎖）、目前這一步的一句說明。

## 2026-12-02 Stepper

hpc-arena 的關卡頁要橫向的 Stepper（編號、狀態字完成、目前、未開始、不適用、未解鎖、目前這一步一句說明），窄時改直向。實驗室：https://claude.ai/artifact/VYW4k63GZGtqCL4Ahv6AS3

SeanYeh 的選擇（原話）：「C」，以及「注意圓圈內的文字要在正中間」

- C：只有圓圈和標題排成一行，狀態看圓圈；下方用較大的字寫目前這一步、說明和動作。（其他選項：A 圓圈在一條線上、標題和狀態字在下面；B 一排區段、上緣色條。）
- 窄時三個選項共用的直向清單：左邊一條線串起圓圈，每一步寫標題和狀態字，目前這一步在原處加說明和按鈕。
- 圓圈裡的數字在正中間：數字的文字框裁到數字的高度（`text-box: trim-both cap alphabetic`），測試檢查上下左右的中心差 0.5 px 以內。

### AI 定的細節（待確認）

- API：`steps`（`id`、`title`、`description`、`action`、`status`）、`value`（目前這一步，前面算完成、後面算未開始）、`orientation`、`statusLabels`、`label`（預設「進度」）。狀態的名稱：`done`、`current`、`todo`、`skipped`（不適用）、`locked`（未解鎖）。
- 改直向的寬度：元件自己的寬度小於 560 px（container query，固定，不能設定）。
- 標記：完成是綠色實心加打勾、目前是強調色實心加 4 px 淡色外圈、未開始是空心圓、不適用是虛線圓、未解鎖是灰底加鎖；圓圈橫向 24 px、直向 28 px；完成之後的連接線是綠色。
- 橫向時狀態字只給螢幕閱讀器；每一步念「第 3 步，提交程式，目前」。
- 說明和動作只在目前這一步顯示。

## 2026-12-02 什麼時候用分頁

SeanYeh 問（原話）：「什麼時候應該要使用 tab 什麼時候要直接全部列出來，請具體詳細的說明」；看過說明後要寫進規則（原話）：「要」

- 寫進 Tabs 的 README「什麼時候用分頁」：三個條件都成立才用分頁（一次只做一件事、每塊都大、各塊平行沒有順序），任何一項不成立的情況直接列出來；數量 3 到 6 個；名稱說出職責並標數量；預設停在最常用的分頁。
- `guidelines.md`「選元件看用途」加一條：預設列出來，三個條件都成立才用 Tabs。

### AI 定的細節（待確認）

- 分頁數量的範圍（2 個通常不用、3 到 6 個、超過 6 個重新分類）。

## 2026-12-02 LogView 換行

hpc-arena 的回饋（節錄）：窄的 Drawer 裡，長的錯誤行（常是最後一行、最重要的訊息）被切掉，要在記錄區裡左右捲動；希望加選填的 `wrap`，時間或行號對齊第一列，預設可以不換行。

做法：沿用已確認的「不換行」為預設（README 標為看情況），加選填的 `wrap`，不改既有行為。

### AI 定的細節（待確認）

- `wrap` 預設 false。
- 換行時接續的列縮排 4 個字寬，縮排裡一條 2 px 的線，和 CodeView 換行的樣子相同。
- 虛擬捲動照常：每一列畫出後量高度，量到之前當成 20 px；寬度改變時重新量。

## 2026-12-02 Grid 的欄距

hpc-arena 第二次審查（節錄）：滑鼠裝置預設緊湊密度，區塊間距 8 px；Card 在 Grid 裡沒有框，兩欄（[2, 1]）靠在一起，左欄標題列尾端的「0 / 9 通過」和右欄的「技術規格」讀成一句，靠右的按鈕貼到欄的邊緣。實驗室：https://claude.ai/artifact/QmVediX94E8KfqwpuVY52x

SeanYeh 的選擇（原話）：「A 至少 24 px (Recommended)」；更正實驗室的說明（標準密度也會從 16 px 變 24 px）後：「兩種都至少 24 px (Recommended)」

- A：Grid 左右的欄距 `max(block-gap, space-6)`，每種密度至少 24 px；上下的區塊間距照密度不變。（其他選項：B 欄距 32 px 加中間一條細線、維持 8 px。）
- 取代原本「左右和上下都是 block-gap」的寫法。

### AI 定的細節（待確認）

- 套用到所有 Grid，包括一排 KpiCard（有陰影的卡片）。

## 2026-12-02 放在主機外框裡的頁面、LayerGraph 的狀態文字

hpc-arena 的回饋（節錄）：在 Claude app 的深色模式裡，artifact 的外框注入沒有 layer 的 `:root{color-scheme:light}` 和 `body{background:#fff;color:#000;font:14px system-ui}`，系統的 CSS 在 layer 裡，主機的 body 贏；Drawer、Dialog、Menu、Toast 放在 body 下，繼承黑色 14 px 系統字，深色底上看不到。主機已經在 `<html>` 設 `data-theme` 時，`initTheme` 用系統設定蓋掉。LayerGraph 的狀態字是執行用的，課程地圖要「進行中、未解鎖、規劃中、已完成」，希望和 Stepper 一樣有 `statusLabels`。

SeanYeh 的選擇（原話）：「沒有存過選擇時照主機 (Recommended)」

- 浮層：Base UI 放浮層的 `div[data-base-ui-portal]` 自己帶字色、字型、字級、行高和 `color-scheme`，主機的 body 規則傳不進來（直接修，屬於缺陷）。
- `initTheme` 和 `themeScript`：使用者沒選過主題時沿用主機的 `data-theme`；選過淺色或深色時用使用者的。
- LayerGraph 加上 `statusLabels`（API 補齊，和 Stepper 一致）。
- AGENTS.md 和 `theme.md` 寫出放在主機外框裡時，頁面本身要加的 `body` 規則。

### AI 定的細節（待確認）

- 存的是「自動」也算沒選過（`initTheme` 第一次執行就會存「自動」，分不出來）；這時「自動」跟著主機，不跟系統。
- 主機原本的值記在 `data-theme-host`；主機之後再換 `data-theme` 時沒有另外跟著處理（強調色的衍生色可能不同步）。
- `body` 和浮層的 `color-scheme` 依 `data-theme` 設定（深色以外都是淺色）。

## 2026-12-02 FloorPlan 組名讓給分區標籤

AEO 的回饋（節錄）：0.69.0 的 FloorPlan 傳 `groups` 時，手機大小（320×568、360×640、360×800、390×844、640×360）的圖有一兩個主要分區的標籤整個不見（名稱和數字），不傳 `groups` 時還在；因為組名的位置先被當成佔用。建議分區標籤（至少主要或警示分區的數字）優先於組名；組名之間也沒有互相避開。

SeanYeh 的選擇（原話）：「分區標籤優先 (Recommended)」（取代原本 AI 定的「組名先放，分區標籤避開它」）

- 分區標籤先放；組名之後放，避開標籤、引出線、右下角按鈕和其他組名：左上角上方、右上角上方、左下角下方、框內左上角，都不行時截短（至少 4 個字的寬度，「…」），再不行不寫，細框留著。

### AI 定的細節（待確認）

- 組名的候選位置與順序、截短的最小寬度、放不下時不寫。

## 2026-12-02 LayerGraph 的未解鎖

hpc-arena 轉來 SeanYeh 的決定（節錄）：課程地圖的「未解鎖」關卡不能畫刪除線；LayerGraph 只有 `skipped`（名稱加刪除線），未解鎖是「還沒開放」，不是取消。

SeanYeh 確認（原話）：「加 locked (Recommended)」

- LayerGraph 加上 `locked`：鎖的標記、名稱淡色、不加刪除線，預設字「未解鎖」（`statusLabels` 可以換），左邊色條和等待中一樣；和 Stepper 的 `locked` 同名。`skipped` 維持刪除線。

## 2026-12-02 SideNav 的帳號區、選單按鈕

hpc-arena 管理中心改版的回饋（節錄）：SideNav 沒有帳號區，帳號和登出只好放進頂部列的選單；Menu 的按鈕固定是只有圖示的「更多」，手機頂部列有帳號、切換角色、PageHeader 的其他操作時出現三個一樣的「更多」。希望 SideNav 有帳號區（名稱、角色、帳號和登出的選單；收合時頭像加提示），Menu 可以用文字或自訂圖示的按鈕，並規定頂部列可以有幾個「更多」。實驗室：https://claude.ai/artifact/LPwAV3s8bHBeeDFMjs3LvK

SeanYeh 的選擇（原話）：「A 頭像加名稱和角色 (Recommended)」、「X 各用自己的按鈕 (Recommended)」

- A：SideNav 底部的帳號區，圓形頭像、名稱和角色兩行、向上的箭頭，選單往上打開；收合時只剩頭像，滑過或焦點時顯示名稱。（其他選項：B 頭像加名稱一行、C 貼齊底部的一條。）
- X：頂部列最多一個「更多」；切換角色是「目前的角色加向下箭頭」的文字按鈕，帳號是頭像。（其他選項：Y 帳號和角色都搬到側邊欄。）
- 新的 API：SideNav 和 AppShell 的 `account`（`name`、`role`、`avatar`、`items`）；Menu 的 `text`、`trigger`、`header`、`side`。

### AI 定的細節（待確認）

- 預設頭像是名字的第一個字，`accent-soft` 底、`accent-text` 字，32 px。
- 收合時選單最上面多一行「名稱，角色」。
- AppShell 不釘選的側邊欄（滑過才展開）在帳號選單打開時不收回。

## 2026-12-04 FloorPlan 清楚的外框、沒有數值的分區可以選

AEO 的請求（節錄）：FloorPlan 加兩個選配功能，預設行為不變。一、房間邊框清楚的選項：用 line-strong（3:1）畫每個房間的外框，取代背景色外框，讓底色相近時房間仍分得開；虛線空氣邊界、hover、選取狀態仍要看得到；亮暗色。二、沒有數值的房間也能 hover、聚焦、選取（滑鼠、觸控、鍵盤），只顯示名稱，不編數值、不上狀態色。用途：設定頁上點平面圖選房間，當時還沒有任何讀數。

SeanYeh 確認（原話）：「照做 (Recommended)」

- `borders="strong"`：分區的外框是 `line-strong`、1 px。
- `selectEmpty`：沒有數值的分區是按鈕，名稱就是它的無障礙名稱；標籤和提示只有名稱；選取時有一樣的外框；滑過或選取時虛線框裡是 `surface-sub` 底。

### AI 定的細節（待確認）

- prop 名稱 `borders`（`'surface' | 'strong'`）與 `selectEmpty`；strong 外框 1 px；沒有數值的分區滑過與選取時的底色。

## 2026-12-04 FloorPlan 空分區的警示

AEO 的追加請求（節錄）：selectEmpty 的空分區要能標警示。分區帶 tone warning 或 danger（與可選的狀態文字，例如「門檻有誤」）時，即使沒有數值，平面圖上也要有警示外框、標籤上的警示圖示與狀態文字，讀屏名稱含狀態；仍不顯示數字與「沒有資料」。不能只靠顏色。未帶 tone 的空分區和現在一樣。

SeanYeh 確認（原話）：「照做 (Recommended)」

- 和有數值的分區相同的警示外框與圖示；狀態字取代數字的位置；名稱念「名稱，狀態」。

### AI 定的細節（待確認）

- 沒給 `state` 時的狀態字：warning 是「注意」，danger 是「危險」。

## 2026-12-09 Checklist

hpc-arena 和 Kura（D2）要分組的檢查清單：每列 Badge 狀態、名稱、一句結果、動作（看原因、看輸出），每組和全部有完成數（「3 / 9 通過」），即時更新；長的輸出依 2026-12-02 的決定開在 Drawer。實驗室：https://claude.ai/artifact/RR6fPuDN6BVpiuo2S2Q4tN （版面 A 一張清單、B 每組一張卡、C 全部通過的組收成一行；總數 N1 只有文字、N2 文字加分段條、N3 文字加進度條）

SeanYeh 的選擇（原話）：「B N2」

- 每組一張淺陰影的卡，組頭左邊組名、右邊這組的通過數，下面這組的分段條。
- 最上面是全部的通過數加分段條，一項一格，依狀態上色。

### AI 定的細節（待確認）

- 狀態名稱沿用 LayerGraph：`waiting` 等待中、`running` 執行中、`passed` 通過、`failed` 失敗、`skipped` 已略過；`skipped` 不算進總數，也不在分段條上。
- 有失敗時通過數後面接「，1 失敗」紅字；全部的通過數 18 px 粗體，組的 14 px。
- 分段條高 6 px、格距 3 px；通過 `success-text`、失敗 `danger-text`、執行中 `accent-text`、等待中 `line`。
- 動作按鈕是 `quiet`，等待中的列沒有；念「看原因：小測資 2」。
- 窄（元件寬度小於 560 px）時結果換到名稱下面。
- `summary={false}` 拿掉最上面的總數；組名預設 `h3`（`headingLevel`）。

## 2026-12-09 觸控點擊範圍不蓋住整頁

Checklist 實驗室在手機上整頁點不動：觸控裝置上每個按鈕的 48 px 點擊範圍是絕對定位的 `::after`，頁面自己的 CSS 拿掉按鈕的 `position`（`all: unset`、`position: static`）時，它以外層為準放大，蓋住整頁。選項：鎖住（推薦）、只放大設計系統自己的按鈕、維持並在 `ui check` 警告。

SeanYeh 的選擇（原話）：「Lock it (Recommended)」

- 放大點擊範圍的控制項一律 `perspective: 1000px !important`（在 `touch.css`）：元素自己就是 `::after` 的定位基準，頁面的 CSS 拿不掉。

### AI 定的細節（待確認）

- 選項裡寫的是 `contain: layout !important`；實測它會讓一般 `<button>` 失去基準線（和旁邊的文字差 3 px），所以改用同樣能鎖住、不動基準線的 `perspective`。代價：觸控裝置上這些控制項自己設的 `perspective` 無效，裡面的 3D 變形會有透視（設計系統沒有用到）。

## 2026-12-10 側邊欄只留一個按鈕

使用者的要求（原話）：「工具清單裡面的丁選可以拿掉嗎，只透過另一個實現一樣的效果嗎」。提出的做法：拿掉圖釘，只留收合按鈕，在「收合（72 px 圖示列，滑過展開疊在內容上）」和「展開（208 px 固定在內容旁）」之間切換；少掉「72 px 固定、滑過也不展開」的狀態。

SeanYeh 的選擇（原話）：「照上面的建議做」

- 左下角只有一個按鈕，圖示 `sidebar-simple`：收合時「展開側邊欄」，展開時「收合側邊欄」。
- AppShell 的 `defaultPinned` 改名 `defaultExpanded`；SideNav 的 `pinned`、`onPinnedChange`、`onPin` 不再有作用。舊名稱仍可傳，開發時 console 提醒。

### AI 定的細節（待確認）

- 圖示列被滑過或 Tab 展開、疊在內容上時，按鈕仍是「展開側邊欄」，按了固定在內容旁邊（SideNav 新的 `overlay` prop）。
- 選擇記在 `ui-nav-expanded`。還沒用過新按鈕的人：釘選且展開的當作展開；沒釘選、或釘選後收合的當作收合（後者滑過時會展開）。
- 按了收合後滑鼠還在圖示列上時不馬上展開，要先離開再移回來；切換後焦點移到新位置的同一個按鈕。

## 2026-12-10 DataTable 排行榜

hpc-arena 的排行榜：每欄可以控制排序、第一次點標題就是「最好的在上面」；即時更新時列的順序不動，等讀者按「重新排序」；自己那一列要標出來；依表格自己的寬度變緊湊（不改成卡片），標題列和第一欄固定；分數格有數值、這一欄的名次和細條。實驗室：https://claude.ai/artifact/6qt4oe8S83Q2SPtSuQ7hVR （分數格 C1 名次和數值一行、細條在下，C2 細條在數值左邊同一行，C3 細條當底色；自己那一列 M1 底色、M2 左邊線加「你」、M3 都有；捲走時 S0 不處理、S1 黏在表格底部；新成績 U1 表格上方提示、U2 浮動膠囊按鈕、U3 列旁 ↑2 ↓1 加標題列按鈕的小圓點）

SeanYeh 的選擇（原話）：「C2 M2 S1 U3 表格要對齊，現在進度條是沒有每個 row 2對齊的」「數字與單位也要對齊」「表格如果可以左右滑的話是不是要有漸層？請根據之前的設計統一」

- 分數格一行：細條、數值、單位、名次；四個部分在同一欄的每一列都對齊：數值靠右，單位自己一直線，數值和單位底部對齊。
- 自己那一列：左邊 3 px 強調色線，名稱後面「你」；底色不變。捲走時黏在表格底部。
- 有新成績時數值直接更新，列的順序不動；名次會變的列在名次旁寫 ↑2 或 ↓1，標題列的「重新排序」出現強調色小圓點。
- 比外框寬時左右捲動，沿用 DataTable 和 LayerGraph 共用的做法：右邊還有欄位時右緣 48 px 漸層，下方靠右「向右捲動」（觸控螢幕「左右滑動」），第一次左右捲動後隱藏但保留位置。

### AI 定的細節（待確認）

- 細條 56 px（緊湊 36 px）、高 4 px（緊湊 2 px），長度是和這一欄最好的值相比；名次前三名用強調色粗體。
- 換了的數值閃一下暖色底（1.6 s）；減少動態效果時改成外框。
- 表格寬度小於 640 px 時緊湊（列高 44 px）。
- API 名稱：欄位 `better: 'higher' | 'lower'`、`standing: true`；表格 `place`（名次欄，72 px，緊湊 56 px）、`isMine`、`mineLabel`（預設「你」）、`holdOrder`、`sort` / `onSortChange`、`cards={false}`（不變卡片，窄時緊湊表格）。緊湊時主要欄最小 120 px。
- 名次欄寫目前畫面的順序；分數格的「#n」是那一欄的名次，同分同名次（1、1、3）。
- 單位沿用 DataTable 的單位樣式（和數字同大小），不是實驗室的小字淡色。
- `holdOrder` 時改排序、搜尋、篩選會立刻重排；只有資料更新時才等「重新排序」。

## 2026-12-10 ui check 的資訊佔比（6B）

照 2026-11-30 間距 lab 的 6B（「1A / 2B / 3C / 4A / 5B / 6B」）：手機第一屏內容 ≥ 50 %，低於就失敗，列出最大的空白。

### AI 定的細節（待確認）

- 內容的量法和 lab 相同：放文字的區塊（標題、表格的列、清單項目、數字）算它的內容框（不含內距），圖、圖表、圖片和控制項算整個框；外距、內距和區塊間距是空白。區塊比裡面的文字高 2.5 倍以上時只算文字那幾行。
- 只量 AppShell、ConsoleLayout 的頁面，而且內容要填滿第一屏（到底部 64 px 以內）：單一元件的預覽和內容很短的頁面不量。底部的分頁列（MobileTabBar）和固定在下方的列不算頁面內容。
- 失敗訊息列出最高的 3 段整列空白（16 px 以上）和那裡的元素。
- 目前的範本：dashboard 55 %、list-detail 52 %、ConsoleLayout 監控 53 %。

## 2026-12-10 CodeEditor、DiffView、DataTable 展開列、ChoiceCard、StatEquation、KpiCard 大卡

hpc-arena 要寫程式的編輯器（CodeMirror 6）、兩份程式的差異、DataTable 列下方的短細節、用卡片選一個；Kura 要把數字的算法寫出來（D1）和一頁最重要數字的大卡（D3，2026-11-30「之後經 option lab 再做」）。實驗室：https://claude.ai/artifact/N7DTBqJ64ctBfv5As6JpTM （E 底色、T 上方工具列、S 下方狀態列、M 錯誤標示、V 差異排法、W 行內改字、F 沒改的段落、R 展開區樣子、O 同時展開幾列、C ChoiceCard 選中樣子、Q StatEquation 排法、H 大卡內容）

SeanYeh 的選擇（原話）：「E2 T2 S1 M2 V3 W2 F2 R1 O1 C3 Q3 H2，之前的 CodeView 不是深色的嗎」。問 CodeView 是否跟著改深色時（原話）：「兩個都是跟著主題，預設是深色與淺色，其次是跟著原本系統的顏色，CodeView 與 CodeEditor 要是一樣的底層」；DiffView：「和 CodeEditor 一樣」。

- 之後補充（原話）：「不是改成 E1，而是可以讓使用這個 ui-design system 自己自己選擇兩套，低一套是現在的頁面主題，另一套是深黑與淺白」。
- CodeEditor、CodeView、DiffView 用同一套底色和語法顏色，有兩套讓用設計系統的頁面選：預設跟頁面主題（淺色、深色；主題跟系統時照系統）；另一套是深黑與淺白（深色主題純黑底、淺色主題純白底）。
- CodeEditor：上方一列檔名、語言選單、「重設」「複製」，頁面可以加按鈕（T2）；下方狀態列寫游標位置和錯誤數，點錯誤數跳到那一行（S1）；編譯錯誤整行淡紅底、訊息寫在行尾（M2，和 LogView 的錯誤行一樣）。
- DiffView：寬度 720 px 以上左右並排、窄時上下合併（V3）；一行只改幾個字時加深改到的字（W2）；沒改的段落只留前後 3 行，中間收成「顯示 n 行未變更」（F2）。
- DataTable 展開列：灰底、「欄名｜內容」上下排，和長文字欄位的展開相同（R1）；可以同時展開多列（O1）。
- ChoiceCard：沒有圓鈕，選中時強調色框加右上角打勾（C3）。
- StatEquation：結果大字，算式一行小字在下面（Q3）。
- KpiCard `size="hero"`：數字在上，整寬面積圖在下（H2）。

### AI 定的細節（待確認）

- 兩套底色的切換：元件的 `codeTheme="page" | "contrast"`，或頁面在 `<html>`（任何外層）加 `data-code-theme="contrast"` 一次換掉頁面上所有程式碼；元件自己的 `codeTheme="page"` 可以留在頁面主題。
- 深黑與淺白的顏色：底 #ffffff / #0a0a0a，次要底 #f4f4f4 / #171717，字 #0a0a0a / #fafafa，次要字和行號 #5e5e5e / #a3a3a3，線 #d9d9d9 / #2b2b2b（中性灰，不帶頁面的暖色）；語法顏色沿用 `code-keyword`、`code-constant`。
- ChoiceCard：間距 12 px，內距上下 12、左右 16 px，圓角 `radius-md`；每張最少 220 px，少的時候撐滿一列；標題 16 px 半粗、說明 14 px、規格和停用原因 12 px；打勾 22 px、離右上 12 px，出現時縮放加淡入（減少動態只淡入）；停用的卡片 `surface-sub` 底；超過 6 個選項、停用沒有原因、都沒有說明時開發時警告。「1×」寫成「1 倍」（× 是特殊字元）。
- StatEquation：標籤 14 px、結果 31 px Geist Mono 粗體（NT$ 和單位一半大小）、算式 12 px；只有加減；結果不從 0 數上來、不縮寫成「萬」，讓算式加得起來；第一項是減時寫「− 名稱」、念「負」；只有台幣念「元」。不能放進 KpiCard，放在 Card 或 Grid 的格子裡。
- KpiCard `size="hero"`：數字用 `text-display`（49 px，不是 lab 的 48 px，沿用 token）、卡片窄時縮到最小 28 px；面積圖 80 px 高、內容寬度；在 Grid 裡占 2 欄，Grid 窄於 760 px 時自己一列；金額的 NT$ 照一般 KpiCard（和數字一樣大），不像 lab 的小字；一頁最多一張。
- CodeEditor：CodeMirror 6 在 bundle.js 之外另一個檔 `codemirror.js`（約 565 KB，gzip 189 KB，含 C、C++、Python、JavaScript），用到時才載入；載入前用 CodeView 的上色顯示同樣的文字，不跳動。程式碼和上方工具列同底色（和 CodeView 一樣是 `surface-sub`；深黑與淺白時是純黑／純白），游標那一行 `surface`，錯誤行是 danger 6 % 混進 `surface`、行號 `danger-text` 半粗、同一行多個錯誤用「；」接起來；選取和配對括號 accent 22 %。長行換行不橫向捲動。語言選單只在 `languages` 有 2 個以上時出現；「重設」只在有 `resetValue` 或 `onReset` 時出現，不再確認、可以 Ctrl Z 復原；「複製」一直在。Tab 縮排 4 格，沒有搜尋面板、自動完成、自動補括號。沒有給 `height` 時跟著程式碼長高，最少 10 行。CodeMirror 會插入 inline `<style>`，禁止 inline style 的 CSP 下編輯器外觀會不對（README 有寫）。
- DiffView：並排的寬度門檻 720 px（量元件自己的寬度，伺服器和量到之前先上下合併）；Myers 行差異，超過 1000 處改動時中間那段整段當刪除再新增；行內改字以「字、連續空白、連續標點」為單位，沒改的字至少占較長那行的 40 % 才標，超過 1000 字的行或兩版合計超過 5000 行不標；只藏 1 行時不收合，展開後焦點移到第一行；行底色是 danger／success 8 % 混進底色，改到的字 25 % 並改用 `ink`（語法色在那上面不到 4.5:1）；收合列 32 px、`info-text` 12 % 底；檔名和兩個版本名稱之間用 arrow-right 圖示；兩版相同時寫「兩個版本相同」；複製時不含行號、記號，並排時只複製選取開始的那一邊。淺色主題的行底色偏淡（要讓行號和語法色維持 4.5:1），要更明顯需要取捨。
- DataTable 展開列：API 是 `details={(row) => [{ label, value }]}`，和長文字欄位的細節排在同一個展開區（長文字在前）；沒有細節的列沒有箭頭但保留那一格；卡片上是「顯示細節」／「收合」文字按鈕，放在欄位下面。

## 2026-12-16 DataTable 對齊與欄標題的三態勾選

AEO（多層 IDF 上傳的層清單）轉來 SeanYeh 確認過的規則：標題一律靠左（數字欄也是）、一行、垂直置中；數字靠右、文字靠左；只有勾選框的欄，勾選框在格子正中間；格子裡的輸入框、下拉選單填滿欄寬；新的欄選項 `headerCheck`，三態勾選框在欄的正中間。參考假畫面：https://claude.ai/artifact/HbRPGuxwHZzu8LeVQ4Z2mN

向 SeanYeh 確認時（原話）：「勾選匡靠右，避免標題與 three state box 重疊」。再問各列的勾選框：「也靠右，和標題對齊 (Recommended)」；其他三項（數字欄標題靠左、輸入框和下拉選單填滿、手機卡片上方帶 label 的勾選框）：「都照做 (Recommended)」。

- 欄位標題一律靠左、一行（數字欄也是）；格子裡數字靠右，文字靠左。
- 只有勾選框的欄（沒有 `headerCheck`）：勾選框在格子正中間（水平、垂直）。
- 格子裡的 TextField、Select 填滿欄寬，左右只留格子的內距。
- `headerCheck: { checked: true | false | 'mixed', onChange, label }`：欄名靠左，三態勾選框在標題右端；那一欄各列的勾選框也靠右，和它在同一條垂直線。自動欄寬容得下欄名、間距和勾選框，不重疊。AEO 再轉來 SeanYeh 實測的問題：拖窄「建立」欄時欄名和勾選框重疊、`aria-valuemin` 是 48；拖曳和方向鍵的下限改成左內距＋欄名＋12 px＋勾選框＋右內距，`aria-valuemin` 報同一個值，欄名不截斷。
- 卡片版面：AEO 再轉來多個 `headerCheck` 欄的卡片排法（清單上方 sticky 的迷你標題列、卡片右上角依序放勾選框、超過 3 欄改成一般欄位列、所有卡片的欄名和值垂直置中）。問 SeanYeh 時他選（原話）：「先做對齊，其他做 option lab (Recommended)」。這一版只做對齊：卡片裡 `headerCheck` 欄的勾選框靠卡片右緣，和輸入框右緣對齊；清單上方每欄一行，`label` 在左、勾選框在右，和卡片的勾選框對齊；值是控制項（輸入框、下拉選單、勾選框、開關、按鈕）時欄名垂直置中，文字值的欄名仍在第一行。迷你標題列和多欄排法待 option lab。`label` 是讀屏名稱和提示；點它不排序；多個 `headerCheck` 欄互不影響。手機卡片沒有表頭：清單上方一行，每個 `headerCheck` 欄一個帶 `label` 的勾選框。全勾、全取消的邏輯由使用方決定（文件建議有未勾就全勾、全勾就全取消，停用列不算，有篩選時作用於符合的每一列）。

### AI 定的細節（待確認）

- 欄名和標題勾選框之間至少 12 px；量欄寬時勾選框緊接在欄名後 12 px，所以欄寬是內距＋欄名＋12 px＋勾選框（22 px）。拖曳欄寬時最小寬度也算進勾選框。
- `headerCheck` 欄算短欄：寬度貼合內容，不會是佔剩下寬度的主要欄，也不會是手機卡片的標題。
- 標題的勾選框和「全選」是同一個勾選元件，`label` 用 Tooltip 顯示（觸控螢幕不顯示）；手機上方那一行用 Checkbox（框加 `label` 文字，整個都可以點），多個時同一行、放不下就換行，間距 16 px。
- 「只有勾選框的欄」用 CSS 判斷：格子裡只有一個沒有可見文字的 Checkbox。最後一欄右邊留給欄寬拖曳的 24 px，左邊也留 24 px，勾選框才在格子正中間。
- 填滿欄寬只在表格版面；手機卡片裡的輸入框照舊。輸入框仍至少 220 px（欄位本身的最小寬度），欄寬小於這個時欄會變寬。
- 只改 DataTable；Markdown 表格的標題對齊不變。
- 卡片上方那一行至少 44 px 高、左右內距 16 px（和卡片內容同一條線），整行都可以點。

SeanYeh 再看實際畫面：「上方的 three state check box 與真正的 check box 中間都是空的，感覺少了點什麼」「中畫面與手機畫面的背景顏色不一樣」（兩個顏色是深色的 `#292725` 頁面底色和 `#393632` 卡片底色：中畫面外層 Card 沒有底色，那一行在頁面底色上；手機外層 Card 是卡片底色）。問「全部建立那一行和第一張卡片中間要補上什麼」，他選（原話）：「當成表頭 (Recommended)」。

- 卡片版面的 `headerCheck` 那幾行是卡片清單的標題列：在卡片清單的框裡最上面，`surface-sub` 底、下緣 1 px `line-strong`（和表格的表頭一樣），文字 `text-compact` 粗體；所以手機和中畫面看起來一樣。

## 2026-12-16 頁面區塊在每個寬度同一個底色

SeanYeh 看多層 IDF 假畫面時問（原話）：「上傳建築的背景顏色為什麼會跟著螢幕大小來改變顏色，請根本處理」。原因是 2026-11-30 的 2B（手機區塊是 `surface` 底的區段）和 3C（桌面區塊沒有框、在頁面底色上）在 600 px 交會：同一張 Card 在 599 px 是 `surface`，600 px 變成 `bg`，深色主題差最多（#393632 → #292725）。問他兩個方向時選（原話）：「Page ground everywhere (Recommended)」（其他選項：Surface everywhere，桌面區塊也用 `surface` 底；先做 option lab）。

- Page、Grid 裡的 Card 在每個寬度都照 3C：沒有框、頁面底色、上方一條 `line`、左右內距 0，文字對齊頁面左右邊。2B 的手機區段不再包含這種 Card。
- 桌面是卡片的區塊（KpiCard、SettingsSection、Alert、DangerZone、設定頁內容裡的 Card、和 KpiCard 同一個 Grid 的 Card）在手機仍是貼齊螢幕左右的 `surface` 區段：它們在每個寬度都是 `surface` 底，只有框不同。

### AI 定的細節（待確認）

- 手機上區塊間距維持 8 px：Card 上方的線離上一個區塊 8 px、離自己的標題一個 `card-padding`（桌面是 16 px 和 16 px）。
- 手機上 Card 裡卡片版面的 DataTable 是 `surface` 底的框，左右在頁面內距裡，不再貼齊螢幕邊緣（和 600 到約 900 px 的樣子相同）。

SeanYeh 再看假畫面問（原話）：「為什麼沒有導角」。原因是卡片版面的框在任何 Card 裡都是直角、沒有陰影（假設 Card 本身是框）；Page、Grid 裡的 Card 已經沒有框，框就變成直角。

- （AI 定）Page、Grid 裡沒有框的 Card（不是 `flush`、不和 KpiCard 同一個 Grid）裡，卡片版面的框和表格版面相同：1 px `line` 邊框、`radius-md` 圓角，沒有陰影；表頭那一行跟著框的上方圓角。有框的 Card、SettingsSection 裡仍是直角、沒有邊框（Card 就是框）。

## 2026-12-22 深色主題改成純黑

SeanYeh 的要求（原話）：「我想要讓黑色主題變成純黑色」。lab：https://claude.ai/artifact/9WbtZ5vrJzcBrL3r755cwu 。他的選擇（原話）：「K1 H1 S2 R1」。這取代 2026-11-30 深色各層的底色、陰影和表格的斑馬列、滑過列。

- K1：頁面和卡片都是 `#000000`，只靠 1 px 框線分開。（其他選項：K2 卡片 `#121212`、K3 卡片 `#1e1e1e`。）
- H1：中性灰，沒有色偏。（H2 暖灰。）
- S2：側欄和頂部列比頁面亮一階，`#0d0d0d`。（S1 純黑。）
- R1：直接取代「深色」，主題選單維持三項。（R2 保留深灰，另外多一個「純黑」。）

### AI 定的細節（待確認）

- 灰階：`surface-sub` `#141414`、`line` `#333333`、`line-soft` `#262626`、`line-strong` `#858585`、`ink` `#f5f5f5`、`ink-muted` `#a6a6a6`；輸入框 `#000000`。
- 框線放在 `shadow-card`、`shadow-overlay` 裡（1 px `#333333`），可點的卡片滑過時框線變亮（`#858585`）；手機上貼齊螢幕兩側的區塊改成上方一條線（和 Card 一樣）。
- 選取列 `accent-soft` 是黑底混 26% 強調色（`#091738`）；預設強調色依換算變成 `#5b81e0`。狀態底色是黑底混 16% 狀態色。
- 深色表格沒有斑馬紋，滑過列是 `surface-sub`；固定欄的邊緣改成淡淡的亮邊。
- LogView 深色底 `#0d0d0d`。「深黑與淺白」的程式碼底色維持 `#0a0a0a`。

## 2026-12-22 登入、解鎖、第一次設定的頁面，手機卡片的多個勾選欄

Kura 的 D13（登入類頁面的版型、passkey 登入）和 D14（設定精靈的進度），以及 AEO 的多個 `headerCheck` 欄的卡片排法。兩個 lab：https://claude.ai/artifact/D1WCRr2P9ZCzeazhfrZPAk 和 https://claude.ai/artifact/X6npfhEDdD8a1cLFHBn4D1 。SeanYeh 的選擇（原話）：「A0 B2 C1 D1 E1 F2 G1 H3 H 根據螢幕大小調整」；問窄畫面怎麼調整時：「做 lab」；第二個 lab：「N3 P2」。

- A0、B2、C1：手機卡片維持原樣，每個勾選欄在卡片裡一行，清單上方每欄一行、跟著捲走。（其他選項：A1 右上角對齊、A2 右上角附欄名；B1 固定在上方；C2 前 3 欄在右上角。）
- D1：手機卡片的欄名一律對齊值的垂直中間，文字值有兩行時也是。（D0 文字值的欄名對齊第一行。）
- E1：品牌在卡片裡最上方。（E2 卡片上方。）
- F2：主要「用 passkey 登入」和次要「使用登入碼」之間一條線寫「或」。（F1 沒有「或」、F3 登入碼是文字連結。）
- G1：按「使用登入碼」後同一張卡片換成輸入畫面，有「返回」。（G2 在下面展開。）
- H3：設定精靈用 Stepper，加「第 3 步，共 6 步」。（H1 只有文字、H2 文字加進度條。）
- N3：一行放不下步驟名稱時只留一排圓圈。（N1 進度條、N2 直向清單、N4 進度條可展開。）
- P2：進度在卡片裡，品牌和標題之間；寬畫面的卡片加寬到 820 px。（P1 卡片上方。）

### AI 定的細節（待確認）

- 拆成兩個新元件：`AuthLayout`（版型，也接 `steps`）和 `PasskeyLogin`，不在 `LoginCard` 加 passkey 的 props；`LoginCard` 改用 `AuthLayout`，外觀不變。`Stepper` 的新 prop 叫 `compact`。
- 切換點看步驟名稱實際放不放得下，不是固定斷點；步驟少、480 px 就放得下時卡片不加寬。
- 登入、解鎖的卡片 360 px（和 LoginCard 相同），有步驟時 480 px。
- 登入碼預設 6 位數字，貼上時去掉空格和連字號；`error.passkey` 用 Alert 放在按鈕上方；「返回」清掉輸入的內容；passkey 按鈕用鑰匙圖示。

## 2026-12-22 待確認清單的處理

agent 從待確認清單挑出 8 項，建議都維持現狀，其餘標成「沿用，未逐項確認」；另外說好，其餘項目裡若有改到已確認規則的，再列出來。使用者回覆：「可以」。

確認維持現狀：

- A：SegmentedControl 和 Tabs 高 40 px（取代已確認的 SegmentedControl 28 px）；觸控裝置 48 px、Workbench 的 `mainBar` 裡 28 px 不變。
- B：Toast 一般訊息 3 秒，有「復原」時 10 秒（取代已確認的一律 3 秒）。
- C：清單頁的「新增」放在 DataTable 工具列最右端（`action`），不放卡片標題列。
- D：摘要分段、搜尋和按鈕放得下時同一列；筆數只在搜尋或篩選後顯示。
- E：市場漲跌預設紅漲綠跌，不依語系切換。
- F：表格寬度小於 960 px 又放不下所有欄位時改成卡片。
- G：沒有值的格子寫「-」。
- H：深色表格沒有斑馬紋，只靠框線分列（淺色仍有斑馬紋）。

待確認清單到這一天為止的其他項目：沿用，未逐項確認。規則照現在的寫法用，之後有要改的再改。

另外三項改到已確認的選項，agent 列出來並建議維持現狀，使用者回覆：「可以」：

- I：勾選後，批次操作在表格上方另一條操作列，表頭不變（取代「批次操作 取代表頭」，第 1383 行）。
- J：危險操作沒有紅框，只有標題是紅色，仍放在最下方（取代「危險操作在最下方紅框」，第 1342 行）。
- K：列的勾選框滑過才顯示，表頭的全選框一直顯示（取代表頭也滑過才顯示，第 1237 行）。

## 2026-12-22 移除舊名稱，斷點維持現狀

agent 提議：(1) 移除全部標成 `@deprecated` 的名稱，另外發一版 0.86.0，CHANGELOG 列出每個舊名稱要改寫成什麼；(2) 斷點的數值不改，只把可用的寬度寫進文件並加檢查。使用者回覆：「可以」。

### AI 定的細節（待確認）

- SegmentedControl 的 `options` 改成必填；Dialog 傳 `onClose` 時編譯不過（`modal={false}` 的 `onClose` 不變）。
- Dialog `tone="default"`、DataTable `format: 'datetime'`、FileUpload `status: 'error'` 三個舊寫法沒有標 `@deprecated`，不在這次的範圍；下一版移除（見「2026-12-22 DataTable 的簡化」）。

## 2026-12-22 DataTable 的簡化

agent 量過整個 repo 後列出方向（範例只寫一份、DataTable 簡化、共用拖曳、大型元件分開載入、精簡這份紀錄），建議先做範例、拖曳和紀錄，並整理 DataTable 的清單。使用者回覆：「要」。

DataTable 的清單，agent 建議做 1 到 7、不做 8 到 10，並讓只有搜尋的表格也把搜尋寫進網址。使用者回覆：「好」。

- 做：拿掉 `selectable`（有 `bulkActions` 就能勾選）；`copyText` 併進 `copy`；拿掉 `actionsWidth`、`summary.unit`、`loadingRows`；拿掉舊寫法 Dialog `tone="default"`、DataTable `format: 'datetime'`、FileUpload `status: 'error'`；刪掉重複和無效的 CSS。
- 不做：`urlSync` 和 `urlKey` 不合併（要改的頁面太多）；`views` 保留（Kura 的規格要用）；`maxSort`、`mineLabel`、「/」快速鍵保留。
- 只有搜尋、沒有篩選的表格也把搜尋寫進網址；同一頁兩個表格各給一個 `urlKey`。

SeanYeh 另外同意（「要」）修正三個分隔線的問題：Workbench 的邊界把 Alt、Ctrl、⌘ 加方向鍵留給瀏覽器、按 Enter 還原；放大的頁面裡拖曳跟著滑鼠。

### AI 定的細節（待確認）

- `bulkActions` 暫時拿掉時，勾選先藏起來，`bulkActions` 回來就恢復；這段時間被刪掉或篩掉的列不恢復。（agent 建議由「清掉勾選」改成這樣，SeanYeh：「要」。）
- 沒有搜尋欄（`search={false}` 或 `toolbar={false}`）的表格不讀也不寫網址的 `q`。
- 伺服器渲染的頁面在 hydrate 之後才讀網址的搜尋、篩選和排序。
- 同一頁兩個表格寫同一個網址參數（包括排序）時，開發時在 console 警告。
- 讀者拖出的欄寬不算「各欄的最小寬度」：小於 960 px 的表格拖寬後維持表格、左右捲動，不變成卡片。

## 2026-12-22 DataTable 拖寬一欄時，其他欄怎麼變

lab：https://claude.ai/artifact/1dPU27LXmyQGGApk84Rbg2 。選項：D0 所有欄固定，拖寬就左右捲動；D1 右邊彈性的欄讓出空間；D2 右邊的欄依序讓出空間，短的欄也會縮。SeanYeh 的選擇（原話）：「D1」。

- 邊界右邊的彈性欄（主要欄、`long` 欄）自動縮放，其他欄不動，表格保持填滿；彈性欄縮到最小還放不下時才左右捲動。

### AI 定的細節（待確認）

- 邊界左邊的欄固定成拖曳當時的寬度。彈性欄都拖過時，由最後一欄占剩下的寬度。
- 已存的欄寬照樣讀取：每一欄都有寬度時，最後一欄占剩下的寬度。
- 拖曳後長文字被切掉時，放開滑鼠才出現展開箭頭。
- Markdown 表格的拖曳不變。

## 2026-12-23 hpc-arena 回報的 DataTable 問題

hpc-arena 升級到 0.88.0 後回報。agent 重現後提議修正兩個錯誤並加 `valueText`，SeanYeh 回覆：「好」。

- 沒有值的列在兩個排序方向都排最後，`place` 不編名次，寫「-」。所有欄位的排序都一樣。
- 欄位 `valueText`：顯示 server 給的數字文字，排序、名次和合計仍用數字。

### AI 定的細節（待確認）

- 沒有值：`null`、`undefined`、空字串、`NaN`。`sortValue` 可以回傳 `null` 或 `undefined`。
- 名次只看第一層排序的欄有沒有值；沒有排序時每一列都有名次。
- `valueText` 後面照樣接 `unit`，搜尋和複製也用這段文字。

## 2026-12-23 Checklist 自訂狀態、bare，標題的「越低越好」

lab：https://claude.ai/artifact/AyicJihvpMyFYdXaxZjxAV 。agent 建議 T2 F1 L1，SeanYeh 的選擇（原話）：「都照你的建議」。

- T2：不算通過也不算失敗的項目（`error`）算進總數，件數用警告色接在失敗後面（「3 / 6 通過，1 失敗，1 評測系統錯誤」），分段條是警告色一格。（T1 不另外寫件數；T3 不算進總數。）
- F1：放進 Card、Section、Drawer 的版本（`bare`）沒有框和底色，組和組之間 24 px。（F2 用一條線分開。）
- L1：`better: 'lower'` 的欄，欄名後面同一行接灰色小字「越低越好」；越高越好的欄不標。（L2 寫在第二行。）

### AI 定的細節（待確認）

- `error` 的預設文字是「檢查出錯」，圖示和文字是警告色，按鈕是「看原因」。不同文字的 `error` 分開寫件數。
- `statusText` 和 `tone` 只換那一項的 Badge；計數和分段條的顏色仍依 `status`。
- 狀態欄和這一組最長的狀態字一樣寬，最寬 12 em（窄時 8 em），再長就換行。
- 「越低越好」對螢幕閱讀器是標題的說明，不是欄名的一部分；手機卡片不顯示。

## 2026-12-23 可以點的 KpiCard、小尺寸按鈕、只有圖示的 Popover

AEO 的需求。lab：https://claude.ai/artifact/9oypnfVjUSu8nq4cE2GgfH 。agent 建議 K2 S2 P1，Popover 照圖示按鈕的外觀做；SeanYeh 的選擇（原話）：「照你的意見」。

- K2：KpiCard 給 `onClick` 時整張卡是按鈕，右上角一直有小箭頭，滑過時灰底。（K1 只有灰底；K3 名稱加虛線底線。）
- S2：Button `size="small"` 高 32 px、13 px 字、左右內距 12 px，和安靜的 IconButton 一樣高。（S1 是 28 px。）
- P1：觸控螢幕上外觀不變，點擊範圍 48 px。（P2 變回 40 px 高。）
- Popover `iconOnly` 只顯示圖示，`label` 仍是無障礙名稱；`size="small"` 同 Button。

### AI 定的細節（待確認）

- KpiCard 的點擊範圍就是卡片本身，不往外放大；ConsoleLayout 排成一欄時往外 4 px（列距的一半，相鄰兩格不重疊）。
- 沒給 `actionLabel` 時念「查看平均溫度的詳細資料」。
- 小按鈕的圖示 16 px、圓角 `radius-sm`。
- KpiCard 和 ProgressRing 只在第一次出現時數上來，沒有關掉動畫的 prop。

## 2026-12-24 KpiCard 沒有資料、TimeControl 小尺寸

AEO 升級到 0.90.0 後的需求。agent 建議兩項都做，沿用現有的樣子，不另外做 lab；SeanYeh（原話）：「好，之後都不用問我，有求必應，不知道時想有沒有更好的方法，不然就照建議」。

- KpiCard 的 `value` 是 `null`、`undefined`、`NaN` 時顯示「-」，螢幕閱讀器念「無資料」，不顯示單位和變化；`target` 和 `onClick` 照常。
- TimeControl `size="small"`：兩個按鈕 32 px 高，預設不變。

### AI 定的細節（待確認）

- 「-」用 `ink-muted`，和表格的空值一樣，字級和原本的數字一樣。
- 沒有資料時 `spark` 和 `verdict` 照給的畫。

## 2026-12-24 DataTable 分組、選取一列、緊湊列高

AEO 的需求。假畫面：https://claude.ai/artifact/H7XeFYiYAdtSLYnFThrDyi 。AEO 轉達 SeanYeh 的選擇：「A 和 B 都做，預設 A」。

- A（`header: 'plain'`，預設）：小字標題，只有預設收合的組可以收合。B（`header: 'band'`）：灰底列，每一組都能收合。
- 欄位放不下時不畫被切到的數字，排在下一批，外觀先給 SeanYeh 看。「框外有超限的列」那一行留在 AEO。

### AI 定的細節（待確認）

- AEO 照建議定的：緊湊列高 32 px，觸控螢幕 48 px；標題右邊寫要注意的件數，不自動展開；組的順序固定，只在組內排序；沒有斑馬紋；沒有組的列排最後，標題「未分組」。
- 有分組時不分頁，`place` 在組內編號，`onReorder` 不能用。
- 搜尋或篩選時每一組先展開，清除後恢復原本的收合狀態。
- 選取的列在收合的組裡時展開那一組，選到別組後再收合；讀者可以自己收合它。
- 選取列的外觀和勾選的列相同（`accent-soft` 底、左緣 3 px）。
- `fill` 時列少就比容器矮，不撐滿。

## 2026-12-24 DataTable 子標題和右邊的縫隙

SeanYeh 回報（原話）：「現在看起來子標題活動的時候有問題檔已經有一個子標題掛在最上面時，下面那個再滑上去會一起被往上，另外子標的與 column 的標題中間有縫隙，資料與右邊的寫（邊緣）也是」

- 停在頂端的子標題不被推走，也不蓋到欄名；子標題和欄名之間沒有縫隙；最後一欄的資料和右邊的距離跟其他欄一樣（12 px）。

### AI 定的細節（待確認）

- 下一個子標題直接蓋過停住的那一個；子標題換成兩行時改成推走，因為一行蓋不住兩行。
- 最後一欄只有欄名右邊留 24 px（給欄寬拖曳），只有勾選框的最後一欄左右都是 12 px，取代先前左右各 24 px。

## 2026-12-24 DataTable 放不下的欄

SeanYeh 的選擇（原話）：「按照建議」。建議是：捲動維持現在這樣（自由左右捲動，邊緣淡出），只把下面的「向右捲動」換成欄名加箭頭按鈕（W2）。lab：https://claude.ai/artifact/V655AEfofd9rhGa8b8WxBR 。

- 沒選的：C1 切到的欄留白、C2 切到的欄換成灰底、C3 只排放得下的整欄、W1 文字按鈕。SeanYeh 問「大部分的人都是怎麼設計的」：查到的表格元件和規範多半是自由捲動、第一欄固定、提示旁邊還有欄。
- 已知的代價：邊緣的數字仍可能露出一半。

### AI 定的細節（待確認）

- `stickyFirst` 仍是選填，預設不固定第一欄。
- 那一側沒有欄時按鈕隱藏但留著位置，多按一下不會按到另一顆。
- 超過 3 欄只寫前 2 個名稱加「等」；LayerGraph 仍用「向右捲動」。
- 右緣剛好停在兩欄之間時不淡出：最後一欄已經完整顯示，淡出會讓它看起來像被切到。按箭頭後都是這個狀態。

## 2026-12-24 DataTable 手機上的分組標題

SeanYeh 回報（原話）：「收合的那列上下太長了」。

- 可以收合的標題在手機卡片和觸控螢幕上比 48 px 矮。

### AI 定的細節（待確認）

- 手機卡片畫 36 px；平板的表格上小字標題 36 px、灰底標題 40 px；可以按的範圍仍是 48 px，會超出標題上下各 4 到 6 px。

## 2026-12-24 DataTable 緊湊密度的欄寬

AEO 的需求：1280 px 的側欄（287 px）放不下四欄，希望左右內距 6 px、箭頭不預留寬度。SeanYeh 還沒看過外觀；照他先前的指示（原話）：「好，之後都不用問我，有求必應，不知道時想有沒有更好的方法，不然就照建議」先做。

### AI 定的細節（待確認）

- 640 px 以上：只縮格子的內距（數字左右 6 px），欄名仍是 12 px，拖曳欄寬的範圍才不會蓋到排序按鈕。
- 窄於 640 px（側欄）：欄名也是 6 px，箭頭 10 px，欄寬不能拖曳。
- 排序箭頭疊在欄名後面的內距上，不占寬度；只有緊湊密度這樣。
- 觸控螢幕不變。
- `fill` 在沒有固定高度的直排 flex 裡依內容高，放不下才縮。
- 0.93.0 之後 AEO 回報的三項照做：最後一欄的箭頭 8 px，留在格子裡；列名稱的焦點框畫在文字外 1 px，不壓到字；緊湊密度下面那一行最少高 28 px（一般 40 px），欄名要兩行時會變高。
- 選取一列會打開對話框時由頁面給 `rowPopup="dialog"`：按鈕念成「會打開對話框」，不再是切換按鈕，選取的列用 `aria-current`。

## 2026-12-24 DataTable 邊緣的半個數字

AEO 回報：框寬約 250 px 時「105.5」只看到「10」。SeanYeh 問「有更好的方式嗎」，看過 demo 後對「照 A 做進 DataTable，排不滿整欄的表格用 B」回答（原話）：「好」。lab：https://claude.ai/artifact/8tYmv4NJyjVMccaVzePg1D 。

- A：數字欄一樣寬，剛好排滿，捲動停在整欄。B：沒有完整露出的數字不畫，欄名照畫。取代同一天「邊緣的數字仍可能露出一半」的代價。

### AI 定的細節（待確認）

- A 只用在固定第一欄、其他欄都是數字、讀者沒拖過欄寬的表格；捲動途中照畫數字。
- 比框還寬的數字欄照畫。「放大表格」的對話框用 B，也有寫其他欄的那一行。

## 2026-12-24 DataTable 一樣寬會少露一欄時

AEO 回報 0.94.0 在 1440 和 1920 px 的螢幕由三個數字欄變兩個，1280 px 反而有三個。對「會少一欄時各欄用自己的寬度，剩下的空間分給一開始看得到的那幾欄」，SeanYeh（原話）：「好」。

- 不會少露時照 A。會少露時，打開剛好排滿整欄；往右捲之後邊緣的欄可能只有欄名，數字不畫（B）。
- 比可見寬度還寬的欄照畫數字，不改：留白的話永遠讀不到。

### AI 定的細節（待確認）

- 「少露」比的是捲到最左邊時看得到的欄數；剩下的空間平均分。

## 2026-12-24 Kura 的七項需求

Kura 回報，SeanYeh 要 Kura 直接交過來。照常設授權（「好，之後都不用問我，有求必應，不知道時想有沒有更好的方法，不然就照建議」）做了六項；手機第一個畫面的內容不到 50 % 要改間距或 KPI 的排法，另外討論。

### AI 定的細節（待確認）

- 頁碼最多 9 格，放不下時減到 5 格，再放不下只剩「3 / 120」；省略的地方點了輸入頁碼。
- 導覽的組名：12 px 灰字，代替那條線；收合時換成線，高度不變。
- 抽屜開著時，訊息在抽屜旁邊；旁邊不到 360 px 時在抽屜按鈕列的上方。
- `unreadCount`、`partial`（「已載入 200 筆」）是新的 prop。
- 一般寬度的貨幣符號（€、£、¥、₩）不算特殊字元；韓元寫一般寬度的 ₩。

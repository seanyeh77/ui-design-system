# @seanyeh77/eslint-plugin-ui

## 0.118.1

No changes in this release.

## 0.118.0

No changes in this release.

## 0.117.0

No changes in this release.

## 0.116.2

No changes in this release.

## 0.116.1

No changes in this release.

## 0.116.0

No changes in this release.

## 0.115.0

No changes in this release.

## 0.114.1

No changes in this release.

## 0.114.0

No changes in this release.

## 0.113.0

No changes in this release.

## 0.112.0

No changes in this release.

## 0.111.0

No changes in this release.

## 0.110.0

No changes in this release.

## 0.109.0

No changes in this release.

## 0.108.1

No changes in this release.

## 0.108.0

No changes in this release.

## 0.107.0

No changes in this release.

## 0.106.0

No changes in this release.

## 0.105.0

No changes in this release.

## 0.104.0

No changes in this release.

## 0.103.0

No changes in this release.

## 0.102.0

No changes in this release.

## 0.101.1

No changes in this release.

## 0.101.0

No changes in this release.

## 0.100.1

No changes in this release.

## 0.100.0

No changes in this release.

## 0.99.0

No changes in this release.

## 0.98.0

No changes in this release.

## 0.97.1

No changes in this release.

## 0.97.0

No changes in this release.

## 0.96.0

No changes in this release.

## 0.95.0

No changes in this release.

## 0.94.1

No changes in this release.

## 0.94.0

No changes in this release.

## 0.93.1

No changes in this release.

## 0.93.0

No changes in this release.

## 0.92.1

No changes in this release.

## 0.92.0

No changes in this release.

## 0.91.1

No changes in this release.

## 0.91.0

No changes in this release.

## 0.90.0

No changes in this release.

## 0.89.0

No changes in this release.

## 0.88.0

No changes in this release.

## 0.87.0

No changes in this release.

## 0.86.0

No changes in this release.

## 0.85.2

No changes in this release.

## 0.85.1

No changes in this release.

## 0.85.0

No changes in this release.

## 0.84.0

No changes in this release.

## 0.83.1

No changes in this release.

## 0.83.0

No changes in this release.

## 0.82.1

No changes in this release.

## 0.82.0

No changes in this release.

## 0.81.0

No changes in this release.

## 0.80.0

No changes in this release.

## 0.79.1

No changes in this release.

## 0.79.0

No changes in this release.

## 0.78.0

No changes in this release.

## 0.77.0

No changes in this release.

## 0.76.0

No changes in this release.

## 0.75.1

No changes in this release.

## 0.75.0

No changes in this release.

## 0.74.0

No changes in this release.

## 0.73.1

No changes in this release.

## 0.73.0

No changes in this release.

## 0.72.1

No changes in this release.

## 0.72.0

No changes in this release.

## 0.71.0

No changes in this release.

## 0.70.0

### Minor Changes

- - eslint `ui/no-special-chars`：改用 Unicode 分類判斷（擋 ①、全形「＋＝／～」、彎引號等；全形中文標點、° ‰ ² ³、減號 − 可以用）；recommended 也套用到 .ts、.js，沒有 JSX 的檔案檢查所有字串，有 JSX 的檔案另外檢查 label、title 這類屬性和 toast()、announce() 的文字；`all: true` 檢查全部。
  - 新元件 `StatusGlyph`（`kind`: warning、up、down、done）：和元件內部一樣的警示、漲跌、完成圖示，給頁面自己的文字用。
  - `ui check`：檔案改從暫時的 http 伺服器打開（不再用 file://，模組腳本和 fetch 可以正常運作）；新增 `--dir dist` 檢查建置好的資料夾（伺服器只回應本機的位址，不給 `.env`、`.git` 這類隱藏檔，不跟著指到資料夾外的符號連結，不服務根目錄或家目錄）；找不到 Playwright 的 Chromium 時改用系統上的 Chrome 或 Chromium；特殊字元檢查和 lint 規則相同。
  - FloorPlan：引出的膠囊不再蓋在先畫好的引出線上；`labelPriority` 的說明補上引出膠囊的順序。DataTable：說明窄寬度自動變卡片。

## 0.69.0

### Minor Changes

- 不用特殊字元：凡是可以用文字、數字、ASCII 標點或圖示取代的字元都不用（全形中文標點、° % ‰、畫面上的減號「−」除外）。元件裡的 ⚠ ▲ ▼ ✓ › → 改成 Phosphor 圖示；InfoLine、PageHeader、ProjectSwitcher、TreeList 的「·」改成畫出來的圓點（複製出去是逗號）；空值「—」改「-」，範圍「–」改「至」，「≥／≤」改「以上／以下」，排序面板的「…」拿掉，`format.path` 的省略改成「...」，Mac 按鍵寫 Cmd。新 eslint 規則 `ui/no-special-chars`；`ui check` 檢查畫面文字和名稱裡的特殊字元。

## 0.68.0

No changes in this release.

## 0.67.0

No changes in this release.

## 0.66.0

No changes in this release.

## 0.65.0

No changes in this release.

## 0.64.0

No changes in this release.

## 0.63.0

No changes in this release.

## 0.62.0

No changes in this release.

## 0.61.0

### Patch Changes

- 時區：新增 `setTimeZone('Asia/Taipei')`，`format` 的日期、時間、相對時間和 DataTable、DatePicker、DateRangePicker、Calendar、RelativeTime、TreeList 都以這個時區顯示（沒有設定時是瀏覽器的時區）。`'2026-11-30'` 只有日期的字串在任何時區都顯示成那一天（DataTable 的日期欄原本在 UTC−8 顯示成前一天）。`format.date` 等也收字串；新增 `toDate`、`dayOf`。設了時區時，自己做的日期用 `dayOf(2026, 10, 30)` 而不是 `new Date(2026, 10, 30)`。

## 0.60.0

### Minor Changes

- - DataTable：`mobile: 'status'` 的欄在手機卡片不顯示 `secondary`；只給 `onRowOpen`、沒有 `rowHref` 時編譯不過（加上 `rowHref`，用 Drawer 編輯時給 `?id=…` 這種網址）。
  - eslint：新規則 `use-format`（`toFixed`、`toLocaleString`、`Intl.*Format`、手寫的 `NT$`、`US$`、用 `getMonth()` 拼的日期、手寫正負號，改用 `format`）和 `row-open-needs-href`；`no-native-controls` 也檢查 `createElement('button', …)`、`h('button', …)`。升級後先跑一次 lint，把抓到的地方改用 `format`。
  - `ui check --clicks`：點每個看起來能點的元素，列出點了沒反應的和點了出錯的。

## 0.59.0

No changes in this release.

## 0.58.0

No changes in this release.

## 0.57.1

No changes in this release.

## 0.57.0

No changes in this release.

## 0.56.0

No changes in this release.

## 0.55.0

No changes in this release.

## 0.54.1

No changes in this release.

## 0.54.0

No changes in this release.

## 0.53.0

### Minor Changes

- 區塊之間的距離一致：新 token `block-gap`（32 px，手機 16 px），Page、Grid 的列距（含手機上收成一欄）、Grid 裡的 Page、SettingsLayout 都用它，同一頁上下相鄰的兩個區塊距離一定一樣。手機上 Page 從 32 px 改成 16 px，桌面 Grid 的列距和 Grid 裡的 Page 從 24 px 改成 32 px；Grid 左右的欄距維持 24 px。token 可以有手機值（tokens.json 的 `phone`）。
  
  `ui check` 新增檢查：同一欄上下相鄰的區塊距離不只一種時失敗。eslint 新規則 `ui/no-custom-block-gap`（recommended 裡是 error）：Page 或 Grid 裡自己設 `gap`、`margin` 的包裝元素。
  
  遷移：拿掉在 Page、Grid 之間自己加的 `gap`、`margin`，多張卡片上下排改用 Page（Grid 的一欄放一個 Page）。

## 0.52.1

No changes in this release.

## 0.52.0

No changes in this release.

## 0.51.0

No changes in this release.

## 0.50.1

No changes in this release.

## 0.50.0

No changes in this release.

## 0.49.0

No changes in this release.

## 0.48.3

No changes in this release.

## 0.48.2

No changes in this release.

## 0.48.1

No changes in this release.

## 0.48.0

### Patch Changes

- 8c8aeea: codemap 回報的五項修正：
  
  - Workbench：`views` 或 `defaultLayout` 每次繪製都是新陣列時不再無限重繪（React #185）。版面只看 view 的 `id` 和 `defaultLayout` 的內容；`onLayoutChange` 只在版面內容改變時呼叫，可以直接傳 state 的 setter；分頁列的指示線位置不變時不再更新。
  - Workbench：桌面下方面板上緣的邊界點擊範圍往上延伸到 24 px（WCAG 2.5.8），不蓋住面板的分頁列。
  - 新增 `useFilePicker({ accept, multiple, onPick })`，回傳 `{ open }`：從 Button 的 `onClick` 或 Menu 項目的 `onSelect` 打開檔案選擇，hook 自己管隱藏的 `<input type="file">`。
  - `no-native-controls`：有 `hidden` 屬性的 `<input>` 不算；`<input type="file">` 的訊息提到 `useFilePicker`。
  - `ui check`：句子裡的 Term（`variant="inline"`，或旁邊有文字的預設樣式）和句子裡的連結一樣不算觸控目標，旁邊的文字在其他元素裡也一樣；「卡片外的文字」用 `overflow` 是 `hidden` 或 `clip` 的元素裁過、看得到的範圍量，`text-overflow: ellipsis` 截斷的文字不再被回報。

## 0.47.2

No changes in this release.

## 0.47.1

No changes in this release.

## 0.47.0

No changes in this release.

## 0.46.0

### Patch Changes

- 4872187: `verb-labels` 不再把「送出」「Submit」當成不說明動作的文字；訊息列出可以改用的字。

## 0.45.0

### Minor Changes

- 367948e: `no-native-controls` 也擋 `<textarea>`、`<button>`（用 Button 或 IconButton）、`<a>`（用 Link）和沒有 type 或 type 為 text、search、email、password、number、range 的 `<input>`，可以用 `allow` 選項放行，例如 `['error', { allow: ['a'] }]`；帶 `ui-` 開頭 class 的原生元素不算。`danger-confirm` 和 `one-primary-button` 也看條件式的 `variant`（`variant={x ? 'danger' : 'quiet'}`）。新規則 `no-raw-size`（recommended 裡是 warn）：style 裡寫死的間距、字級、字體、圓角、陰影和 Tailwind 任意值（`text-[13px]`）改用 token。TSX parser 打包進套件，套件只依賴 ESLint，TypeScript 7 專案也能安裝。升級方式：原本的 `<a>`、`<button>`、`<input>` 改用元件，或在設定加上 `allow`；為了 TypeScript 7 另外裝的 `typescript@npm:@typescript/typescript6` 可以移除。

## 0.44.0

No changes in this release.

## 0.43.1

No changes in this release.

## 0.43.0

No changes in this release.

## 0.42.0

### Patch Changes

- fb81a5d: 分檔 CSS 修正：每個 `css/<Name>.css` 都帶齊它需要的其他元件的檔（DatePicker 帶 Calendar、IconButton 帶 Tooltip、Button 帶 Dialog 等），需要的檔排在後面時 build 直接失敗；`LineChart`、`TextField` 等沒有自己樣式的元件也有 `css/<Name>.css`。`styles.css` 的規則順序跟著調整，畫面不變。`backdrop-filter` 與 `user-select` 的 `-webkit-` 寫法移到標準屬性之前，bundler 壓縮後不再丟掉背景模糊。`ui check` 新增一項：列出頁面沒放進 cascade layer、用元素或 `*` 選擇器、又蓋過元件宣告的 CSS（重設 CSS、範本附的 `index.css`）。每個套件加上 README。

## 0.41.0

No changes in this release.

## 0.40.0

No changes in this release.

## 0.39.0

No changes in this release.

## 0.38.0

No changes in this release.

## 0.37.0

No changes in this release.

## 0.36.0

No changes in this release.

## 0.35.0

No changes in this release.

## 0.34.0

No changes in this release.

## 0.33.0

No changes in this release.

## 0.32.0

No changes in this release.

## 0.31.0

No changes in this release.

## 0.30.1

No changes in this release.

## 0.30.0

No changes in this release.

## 0.29.0

No changes in this release.

## 0.28.0

No changes in this release.

## 0.27.0

No changes in this release.

## 0.26.0

No changes in this release.

## 0.25.0

No changes in this release.

## 0.24.0

No changes in this release.

## 0.23.0

No changes in this release.

## 0.22.0

No changes in this release.

## 0.21.0

No changes in this release.

## 0.20.0

No changes in this release.

## 0.19.0

No changes in this release.

## 0.18.0

No changes in this release.

## 0.17.0

No changes in this release.

## 0.16.0

No changes in this release.

## 0.15.0

No changes in this release.

## 0.14.0

No changes in this release.

## 0.13.0

No changes in this release.

## 0.12.1

No changes in this release.

## 0.12.0

No changes in this release.

## 0.11.0

No changes in this release.

## 0.10.0

No changes in this release.

## 0.9.0

No changes in this release.

## 0.8.1

No changes in this release.

## 0.8.0

No changes in this release.

## 0.7.1

No changes in this release.

## 0.7.0

No changes in this release.

## 0.6.1

No changes in this release.

## 0.6.0

No changes in this release.

## 0.5.0

No changes in this release.

## 0.4.1

No changes in this release.

## 0.4.0

No changes in this release.

## 0.3.0

### Minor Changes

- 9e7a950: Breaking: DataTable `format: 'percent'` no longer adds the % sign; add `unit: '%'` (as KpiCard). Rows hidden by filters, search, views or the summary are unchecked, so `bulkActions` only gets visible rows. Drawer `actions` can be `(requestClose) => …` so the footer 取消 asks before discarding changes. A collapsed SideNav parent opens its first page. Every check box uses the same drawn check, drawn only when it turns on.
  
  New ESLint rule `ui/no-tailwind-defaults` (error in `recommended`): Tailwind's own palette, radii and shadows, in className and in cn()/clsx()/cva() calls.

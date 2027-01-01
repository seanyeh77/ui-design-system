# @seanyeh77/ui

## 0.118.1

### Patch Changes

- 手機上 Card 裡卡片版面的 DataTable：線和兩張 Card 之間的線同寬；表格是 Card 最後一個內容時沒有下緣線，兩張 Card 之間只剩一條線。表格在頁面底色上，`padding={false}` 的 Card 裡列的文字和標題對齊，表格和上下的內容相距 8 px。桌面不變，不用改寫法。
- @seanyeh77/tokens@0.118.1

## 0.118.0

### Minor Changes

- - 深色主題改成黑曜石：近黑、帶一點冷色（`bg` `#0b0c10`、`surface` `#13141a`），不再是純黑，卡片比頁面亮一級。淺色主題改成月光石：偏冷的淺灰（`bg` `#f1f3f7`、`surface` `#fafbfd`），不再是純白。頁面自己寫死的 `#000000`、`#ffffff` 改用 token。教材 preset 不變。
  - 圓角是連續的曲線（新 token `corner-smooth`），直線彎進圓角沒有接點。半徑加大：`radius-xs` 6 px、`radius-sm` 10 px、`radius-md` 12 px、`radius-lg` 16 px。自己寫的 CSS 用這些圓角時，加一行 `corner-shape: var(--corner-smooth);`；不支援的瀏覽器顯示一般圓角。
  - 框裡的框和外框同一個圓心：選單、下拉清單、分段控制、輸入框裡的按鈕、主題卡片。
  - 新元件 `Slider`：滑桿，填色的末端一直在滑塊的中心。
  - 新元件 `WheelPicker`：滾輪選擇器，每一列的高度由自己的文字決定。
  - `SystemDiagram`：區域清單很矮時，格子的焦點框不再被切掉；整張圖的最小高度不變。

### Patch Changes

- @seanyeh77/tokens@0.118.0

## 0.117.0

### Minor Changes

- 新元件 `EditorTabs`：像 VS Code 的編輯器分頁列，開著的檔案或終端機可以關閉、在同一排或不同排之間拖曳換位置，作用中的分頁和下方內容連成一塊。
  
  用 Tab 移到要捲動才看得到的項目時，它的 `Tooltip` 不再立刻關掉。`SystemDiagram` 的區域格子捲進畫面時，焦點框不再被切掉。

### Patch Changes

- @seanyeh77/tokens@0.117.0

## 0.116.2

### Patch Changes

- `SystemDiagram`：不能點的水路不再把給螢幕閱讀器的文字顯示在管線上；設備和區域的名稱被截斷時，滑過或用鍵盤移到會顯示全名。
- @seanyeh77/tokens@0.116.2

## 0.116.1

### Patch Changes

- `SystemDiagram`：`fill` 放在太矮的容器時保住自己的最小高度，圖例不再蓋在管線上；選取框不再超出元件，外層捲動時不會被切掉。
- @seanyeh77/tokens@0.116.1

## 0.116.0

### Minor Changes

- 79bd94d: 新元件 `SystemDiagram`：設備與管線的系統圖。由上到下幾排設備，中間是送水和回水的管線，最下面是它們供應的區域；設備、水路和區域都可以點，用同一組 `value`、`onChange`。

### Patch Changes

- @seanyeh77/tokens@0.116.0

## 0.115.0

### Minor Changes

- 新元件 `StatList`：卡片裡並排的 2 到 4 個數字，標籤在上、數值加單位在下，項目之間只有間距、沒有線。
  
  - 窄的時候換成 2 欄。每一項可以有 `tone`（`warning`、`danger`，要附 `note`）、和上次的差（`delta`）和一行說明。
  - `ui check` 新增一項：同一列的數字各有一段上框線、彼此不相連時失敗。改用 StatList，或拿掉那些線。

### Patch Changes

- @seanyeh77/tokens@0.115.0

## 0.114.1

### Patch Changes

- TextField：打字時 `unit`、`prefix` 或 `suffix` 才出現或消失，不再重建輸入框，游標留在原位。原本用零寬字元當作 `unit` 的寫法可以拿掉。
- @seanyeh77/tokens@0.114.1

## 0.114.0

### Minor Changes

- TextField 新增 `options`：可以直接輸入，也可以從常用值中選一個。
  
  - `options={[{ value: '30' }, { value: '60', label: '60 分（1 小時）' }]}`：清單一律列出全部常用值，不限制輸入。選了之後填入欄位並觸發同一個 `onChange(value, event)`。
  - 可以和 `unit`、`prefix`、`hint`、`error`、`required`、`disabled` 一起用；高度、外框和箭頭位置與 Select 相同。
  - 型別 `TextFieldOption` 一起匯出。

### Patch Changes

- @seanyeh77/tokens@0.114.0

## 0.113.0

### Minor Changes

- PasskeyLogin 等待 passkey 時可以改用登入碼；沒有內距的 Card 對齊標題、分頁和表格。
  
  - PasskeyLogin：
    - `loading` 只讓送出的那個按鈕轉圈。passkey 一直沒有回應時，仍然可以切到登入碼並送出。`onCode` 裡先取消還在等待的 passkey（`navigator.credentials.get({ signal })`）。
    - `error.passkey` 除了一句話，也接受 `{ tone, title, text }`：`{ tone: 'warning', title: '請重新登入', text: '登入已過期。' }`。
  - `padding={false}` 的 Card：標題、`Tabs` 的字、表格的工具列和第一欄在每種密度都離卡片邊緣 16 px；`Tabs` 和下面的工具列相隔 16 px。自己加的內距可以刪掉。
  - `ui check` 的手機第一個畫面內容比例：TreeList 的每一列和按鈕一樣算整塊，一列一個名稱的樹不再被判成內容不足；選單或對話框開著時不檢查這一項。

### Patch Changes

- @seanyeh77/tokens@0.113.0

## 0.112.0

### Minor Changes

- 表單改成一欄到底；登入頁的「忘記密碼」移到密碼框下面。
  
  - FormGrid 不再自動排成兩欄：欄位上下排，最寬 560 px。升級後要檢查用到 FormGrid 的頁面：
    - 合起來是同一件事的短欄位（開始和結束日期）用新的 `FormRow` 包起來，表單寬 480 px 以上時橫排。
    - 按鈕改給新的 `actions`，才會和欄位的右邊切齊。
    - `className="is-full"` 沒有作用了，可以刪掉。
  - LoginCard：`forgotHref` 的連結在密碼框下面、登入按鈕上面，不再和密碼的錯誤擠在同一列。

### Patch Changes

- @seanyeh77/tokens@0.112.0

## 0.111.0

### Minor Changes

- 編輯頁和表單：改選項或出現錯誤時，正在編輯的內容不再上下移動。
  
  - 欄位的 `error` 改在標籤右邊，一行；太長時變成「…」，點一下看完整內容。`hint` 在出錯時留著，不再被錯誤取代。TextField、TextArea、Select、MultiSelect、DatePicker、DateRangePicker 都一樣；用 `hideLabel` 時維持在欄位下方。
    - 建議把錯誤寫短（「已經有人使用」），怎麼填寫在 `hint`。
    - 測試若比對 `aria-describedby`：有說明又有錯誤時現在有兩個 id，錯誤在前。
  - PageHeader：
    - 手機上，狀態和主要按鈕在同一列，標題自己一列，最多兩行。
    - 新的 `sticky`：按鈕捲出畫面後，頂部浮出狀態和主要按鈕。
    - 新的 `changes`：點狀態列出每一項從什麼改成什麼，點一項跳到那個欄位。
    - `primary`、`actions` 可以給 `disabled`；「⋯」切齊內容右邊；沒有標題時狀態和按鈕對齊。
  - 規則：有文字的按鈕預設不加圖示，同一排要一致。

### Patch Changes

- @seanyeh77/tokens@0.111.0

## 0.110.0

### Minor Changes

- Section 重新設計，新元件 ItemList。
  
  - `Section`：標題列是圖示、標題和下面的摘要，箭頭移到右邊；內容放在淡底面板上，和標題對齊，段落之間沒有線。新的 props：`icon`、`color`（1 到 6）。`SectionGroup` 有外框（在 Card 裡沒有），展開的標題往下捲時留在畫面上方。自己為 Section 內容加的底色或框可以刪掉。
  - `ItemList`：同類的項目，各有名稱、說明和一個短數值；需要注意的排在最前面，超過 10 項時先顯示 8 項。
  - `Markdown`：`excerpt` 先顯示約 8 行，下面有「顯示全文」。放在 Section 裡時預設開啟；要一開始就顯示全文時給 `excerpt={false}`。

### Patch Changes

- @seanyeh77/tokens@0.110.0

## 0.109.0

### Minor Changes

- DetailList：名稱改成 14 px、半粗、和內文同色，和表單欄位的名稱一樣；原本是 12 px 灰字，不容易讀。左欄預設依最長的名稱決定寬度（原本固定 30%），寬的區塊裡名稱和值不再隔很遠。新增 `layout="columns"`：幾項短的資訊橫向分欄，手機上兩欄。

### Patch Changes

- @seanyeh77/tokens@0.109.0

## 0.108.1

### Patch Changes

- 重新發布 0.108.0 的內容：npm 沒有上架 `@seanyeh77/tokens` 0.108.0，所以 `@seanyeh77/ui` 0.108.0 無法安裝。元件沒有變更。
- @seanyeh77/tokens@0.108.1

## 0.108.0

### Minor Changes

- 手機上的 Tabs 和 DataTable 的檢視分頁（`views`）改成 40 px 高，和按鈕、輸入框一樣；原本是 48 px。觸控裝置上的點擊範圍仍是 48 px。DataTable 檢視分頁的底線改成和 Tabs 一樣（2 px、和標籤同寬）。

### Patch Changes

- @seanyeh77/tokens@0.108.0

## 0.107.0

### Minor Changes

- 手機上（寬度小於 600 px）的輸入框、Select、DatePicker、MultiSelect、搜尋框，以及 DataTable 工具列的按鈕改成 40 px 高，和其他按鈕一樣高；原本是 48 px。觸控裝置上的 SegmentedControl 也是 40 px。按鈕的點擊範圍仍是 48 px。`ui check` 的觸控目標檢查接受 40 px 高的文字輸入框。

### Patch Changes

- @seanyeh77/tokens@0.107.0

## 0.106.0

### Minor Changes

- Checklist：通過數後面寫出略過幾項（「0 / 1 通過，1 失敗，2 已略過」）；一組全部略過時寫「已略過」，不再是「0 / 0 通過」。
  
  Markdown 的程式碼區塊和沒有行號的 CodeView：空行保留一行的高度，不再消失。

### Patch Changes

- @seanyeh77/tokens@0.106.0

## 0.105.0

### Minor Changes

- d8b951a: SignupCard 新增 `defaultValue`：從「請查看信箱」回來修改 Email 時，名稱和 Email 保留填過的內容。`ui add login` 的註冊頁也這樣做。

### Patch Changes

- @seanyeh77/tokens@0.105.0

## 0.104.0

### Minor Changes

- 登入頁可以加其他登入方式和註冊：
  
  - LoginCard 新增 `providers`（Google、Keycloak 等，排在表單下面、「或」之後）、`links`（「註冊新帳號」）、`description`、`accountType="email"`。
  - 新元件 SignupCard：名稱、Email、新密碼，密碼規則一開始就看得到。
  - AuthLayout 新增 `links`（「返回登入」）。`ui add login` 多了註冊、忘記密碼、請查看信箱、設定新密碼的頁面。
  - `TextField type="password"` 有「顯示密碼」按鈕；新增 `labelEnd`（標籤那一行右端的連結）。
  - Card 新增 `href`：整張卡片可以點（課程、專案），標題右邊有箭頭，裡面的按鈕仍可單獨按。取代卡片裡的「查看課程」按鈕。
  - Button 新增 `href`：按了換頁的按鈕，畫成連結、外觀不變。0.103.0 以前寫 `<Button href>` 按了不會換頁；`ui check` 現在會擋寫了 `href` 卻不是連結的元素。
  
  自己的 CSS 若用到 `.ui-pwfield`，改用 `.ui-field-box`。

### Patch Changes

- 80599dd: `ui check`：滑鼠一開始停在右下角，不再停在左上角把收合的側邊欄頂開，也不再偶爾回報側邊欄文字的 color-contrast。
- @seanyeh77/tokens@0.104.0

## 0.103.0

### Minor Changes

- 頁面少了很多橫線，標題比較容易找到。Page、Grid 裡的 Card 在 600 px 以上有一圈圓角框，上方不再有線；`columns={[2, 1]}` 的窄欄沒有框，只在兩塊之間有線。手機上線也只留在兩塊之間。區塊間距加大（標準 24 px、緊湊 16 px、寬鬆 32 px，手機 8 px 不變）；PageHeader 標題加大到 31 px；Card 裡的 Markdown 內文是灰字；DataTable 沒有直線，Card 裡沒有標題和工具列時表頭是框的最上緣。
  
  Card 新增 `footer`：固定在卡片底部，一排卡片的資訊和按鈕會在同一高度。`ui check` 會擋同一排卡片裡高度不一的按鈕；把按鈕移到 `footer` 即可。
  
  ConsoleLayout：很長的 `status` 在頂列裡換行，不再超出。
  
  InfoLine：圓點左右的間距相同。

### Patch Changes

- @seanyeh77/tokens@0.103.0

## 0.102.0

### Minor Changes

- DataTable 的工具列改成一排靠右的圖示：篩選、排序、放大和設定只有圖示（滑過顯示名稱），只有 `action` 寫字；使用中的篩選和排序變成主色並寫數量。新的「»」收起沒在用的工具，有 `storageKey` 時記住。放大表格移出選單，「⋯」換成設定圖示，裡面是欄位和複製成 Markdown。不用改 props；測試裡用「放大表格」選單項目的改成按鈕。
  圖示新增 `arrows-down-up`、`caret-double-left`、`caret-double-right`。
- SideNav 和 AppShell 的側邊欄換了樣子：選中的頁面是灰底，沒有強調色指示條；子頁面排在一條直線旁，箭頭在父項目右邊。側邊欄收合時，打開的子清單用動畫一起收起，再展開時原本打開的一起打開；AppShell 把收起了哪些記在瀏覽器（SideNav 單獨使用時給 `storageKey`）。按「展開側邊欄」「收合側邊欄」時寬度是動畫，不再直接跳。CSS class `ui-nav-bar` 沒有了；大於 1024 px 時側邊欄一直在 `.ui-shell-rail` 裡，固定在旁邊時多一個 `is-expanded`。收合寬度（token `sidebar-collapsed`）從 72 px 改成 63 px，圖示左右的空白一樣寬。

### Patch Changes

- @seanyeh77/tokens@0.102.0

## 0.101.1

### Patch Changes

- DataTable：有 `action` 時，筆數、「排序」和「⋯」不再浮在工具列中間，和 `action` 一起靠右。在 Page、Grid 裡沒有框的 `<Card padding={false}>` 中，工具列、摘要、篩選條件和頁碼貼齊表格的左右邊（原本內縮 16 px）；有框的 Card 不變。
- @seanyeh77/tokens@0.101.1

## 0.101.0

### Minor Changes

- ConsoleLayout 新增 `fixedTop`：頂列的 KPI 和時間固定欄寬，數字變動或回放時不會左右跳；太長的標題、標籤和目標用「…」截斷，右側按鈕一定留在最右邊。標題比整行還長時一律截斷。
  KpiCard：卡片很窄時數字最小縮到 14 px，再放不下時整個寫成「…」並用 Tooltip 顯示完整數字，不再切掉一截。

### Patch Changes

- @seanyeh77/tokens@0.101.0

## 0.100.1

### Patch Changes

- KpiCard：標籤維持一行，放不下時用「…」截斷，滑過、用鍵盤移到或在觸控螢幕上點標籤時顯示全名；數字縮小時那一行的高度和基線不變，單位也在同一條基線上。同一排的數字和下面的字會對齊。Tooltip 新增 `tap`：在觸控螢幕上點一下也顯示，給被截掉、本身不能點的文字用。
- @seanyeh77/tokens@0.100.1

## 0.100.0

### Minor Changes

- 手機（600 px 以下）：Page、Grid 裡沒有框的 Card 上下內距減半（標準密度 16 → 8 px），頁面第一個區塊上方不再有線和內距。

### Patch Changes

- @seanyeh77/tokens@0.100.0

## 0.99.0

### Minor Changes

- PasskeyLogin：登入碼可以有英文字母（`codeFormat="alphanumeric"`），`title` 給和 `action` 不同的標題，`children` 放次要動作（「稍後」），`description`、`codeDescription` 可以是元素（放 Term）；AuthLayout 的 `description` 也可以。
  
  DataTable：在 `padding={false}` 的 Card 裡，頁碼不再超出右邊；兩位數以上的頁碼寬度算對；數字的字型較晚載入時欄寬會重算，金額不再超出格子。
  
  ui check：手機第一個畫面的內容比例，表格的列和清單項目裡每一行字算到整列寬，不再只算字的寬度。

### Patch Changes

- @seanyeh77/tokens@0.99.0

## 0.98.0

### Minor Changes

- KpiCard 新增 `sign`：數字本身是賺賠時（未實現損益），`sign="market"` 加上箭頭、正負號和市場色，`delta` 也寫正負號；`sign="money"` 用收入或支出色。寫法和念法跟 Change 相同。

### Patch Changes

- @seanyeh77/tokens@0.98.0

## 0.97.1

### Patch Changes

- DonutChart：總額較長時（例如「NT$ 1,145,000」），字型載入後不會再變回原本的大小、蓋到圓環上。
- @seanyeh77/tokens@0.97.1

## 0.97.0

### Minor Changes

- 新元件 ChartSwatch：在表格的名稱前面放和 DonutChart、BarList 同色的色塊（給同一個 `data` 和名稱），或用 1 到 7 的編號對應 LineChart、BarChart 的一組資料。
  
  DonutChart：剛好 7 塊時 7 塊都不同色（第 7 塊用 `chart-4`，原本和第 1 塊相同）；超過 7 塊而資料裡已有「其他」時，合併成一個「其他」。BarList 的 `colors="category"` 第 7 列起用 `chart-4`，不再重複前面的顏色。
  
  DonutChart、DataTable 的合計列、StatEquation：有小數的金額加總不再有浮點誤差（總額剛好 .50 時會少 1 元）。DonutChart 新增 `total`：給頁面已經算好的總額。

### Patch Changes

- @seanyeh77/tokens@0.97.0

## 0.96.0

### Minor Changes

- 手機的第一個畫面放得下更多資料：Grid 裡的 KpiCard 兩張一排（單數時最後一張佔整排，數字放不下時改回一欄）；DataTable 的卡片版面列距縮小，在 Page、Grid 的 Card 裡沒有外框、貼齊螢幕左右。

### Patch Changes

- @seanyeh77/tokens@0.96.0

## 0.95.0

### Minor Changes

- DataTable：頁數多時頁碼會省略中間的頁，不再超出畫面，點省略的地方輸入頁碼可以到任何一頁；新的 `partial` 把「共 200 筆」寫成「已載入 200 筆」。
  
  SideNav、AppShell：每組可以給名稱（`title`）。
  
  NotificationBell：新的 `unreadCount`，未讀數不再只能從 `items` 算。
  
  Toast：抽屜開著時訊息不蓋住抽屜的按鈕。
  
  CodeView：沒有標頭時，螢幕閱讀器看不到的元素不再能取得焦點。
  
  useFormErrors：送出失敗後，使用者已經移到別的欄位時不搶焦點。
  
  `format.money`：韓元寫一般寬度的 ₩。

### Patch Changes

- @seanyeh77/tokens@0.95.0

## 0.94.1

### Patch Changes

- DataTable：固定第一欄、其他欄都是數字時，如果一樣寬會少露一欄，各欄改用自己的寬度，一開始看得到的那幾欄平分剩下的空間，打開時仍剛好排滿整欄。
- @seanyeh77/tokens@0.94.1

## 0.94.0

### Minor Changes

- 8c5ace3: DataTable：`rowPopup="dialog"` 讓螢幕閱讀器知道選取一列會打開對話框。修正：`cards={false}` 的窄表格在觸控螢幕上列高是 48 px（原本 44 px）；列名稱的按鈕不會比格子寬，自訂的長文字可以用「…」截斷。
- DataTable：左右捲動的表格停下來時不再露出半個數字。固定第一欄（`stickyFirst`）、其他欄都是數字時，數字欄一樣寬並停在整欄；其他表格不畫沒有完整露出的數字，欄名照畫。「放大表格」的對話框也寫出其他欄名。

### Patch Changes

- @seanyeh77/tokens@0.94.0

## 0.93.1

### Patch Changes

- DataTable：緊湊密度下，寫其他欄的那一行最少高 28 px（原本 40 px）。修正：最後一欄的排序箭頭超出格子 2 px，`ui check` 誤報文字被切掉；列名稱的焦點框壓到最後一個字。
- @seanyeh77/tokens@0.93.1

## 0.93.0

### Minor Changes

- DataTable：`density="compact"` 的欄變窄，數字左右各 6 px，排序箭頭不占欄寬；表格窄於 640 px 時欄名也是 6 px，欄寬不能拖曳。修正：`fill` 放在沒有固定高度的直排 flex 裡會塌成 0 高；`cards={false}` 時不再警告欄名在手機卡片上會被截斷。

### Patch Changes

- @seanyeh77/tokens@0.93.0

## 0.92.1

### Patch Changes

- DataTable：手機卡片和觸控螢幕上，可以收合的分組標題不再是 48 px 高：手機卡片 36 px；平板的表格上小字標題 36 px、灰底標題 40 px，觸控範圍仍是 48 px。
- @seanyeh77/tokens@0.92.1

## 0.92.0

### Minor Changes

- DataTable：放不下所有欄時，表格下面一行寫出左右兩邊沒有完整顯示的欄名，並有往左、往右的箭頭按鈕，取代「向右捲動」的提示。

### Patch Changes

- @seanyeh77/tokens@0.92.0

## 0.91.1

### Patch Changes

- DataTable 修正：下一組的標題往上滑時蓋過停住的標題，不再把它推到欄名上面；標題和欄名之間、最後一欄的資料和右邊之間沒有多餘的空白；鍵盤移到被蓋住的標題時會捲回來。
- @seanyeh77/tokens@0.91.1

## 0.91.0

### Minor Changes

- 05b6702: DataTable：`groupBy` 把列分組（標題兩種樣式，可以收合，標題右邊可以寫要注意的件數）；`value` 加 `onChange` 選取一列；`density="compact"` 是 32 px 的列；`fill` 填滿容器的高度；`scrollRef` 是捲動的框，每一列的 `data-rid` 是列的 `id`。
- 0782659: KpiCard：`value` 可以是 `null`（`undefined`、`NaN` 也算），顯示「-」，螢幕閱讀器念「無資料」，不顯示單位和變化。TimeControl：`size="small"` 的兩個按鈕是 32 px 高。

### Patch Changes

- 修正：窄於 480 px 的 DataTable 不能拖曳欄寬。
- @seanyeh77/tokens@0.91.0

## 0.90.0

### Minor Changes

- KpiCard：`onClick` 讓整張卡可以點（右上角有小箭頭），`actionLabel` 是按鈕的無障礙名稱。Button 和 Popover：`size="small"` 是 32 px 高。Popover：`iconOnly` 只顯示圖示，`label` 仍是無障礙名稱。

### Patch Changes

- ed5d90f: 修正：LineChart 點數少時，滑過的感應區、讀數和狀態帶不再超出圖的左右邊。KpiCard 和 ProgressRing 只在第一次出現時從 0 數上來，之後 `value` 改變直接顯示新值。Alert 和 Toast 裡不能斷行的長字串會換行，不再被切掉。
- @seanyeh77/tokens@0.90.0

## 0.89.0

### Minor Changes

- Checklist：新的狀態 `error`（檢查本身出錯，算進總數並寫出件數）；項目的 `statusText` 和 `tone` 換掉那一項的狀態字和色調；`bare` 沒有自己的卡片，放進 Card、Section、Drawer 用。
  
  DataTable：`better: 'lower'` 的欄名後面會寫「越低越好」。
- bf298a5: DataTable：沒有值的列（`null`、`undefined`、空字串、`NaN`）在兩個排序方向都排最後，`place` 不替它編名次。欄位新增 `valueText`，直接顯示 server 給的數字文字，排序和 `standing` 仍用數字。
  
  修正：短文字和數字欄有 `fullText` 時欄寬量得太窄，內容被切掉。

### Patch Changes

- @seanyeh77/tokens@0.89.0

## 0.88.0

### Minor Changes

- DataTable 拖寬一欄時，右邊的主要欄和 `long` 欄讓出空間，表格保持填滿；它們縮到最小寬度還放不下時才左右捲動。拖過的表格換寬度時也會重新填滿。已存的欄寬照樣使用。
  
  修正：沒拖過欄寬的表格，縮短長文字就放得下時不再左右捲動；拖曳後長文字被切掉時會出現展開箭頭。

### Patch Changes

- 77586ef: DataTable 的 `bulkActions` 暫時拿掉再給回來時（例如重新載入），讀者勾選的列會恢復，不再清掉。
- @seanyeh77/tokens@0.88.0

## 0.87.0

### Minor Changes

- da26df7: 拿掉重複和舊的寫法，改寫方式如下（不改會編譯不過）：
  
  | 元件 | 移除的名稱 | 改寫成 |
  | --- | --- | --- |
  | DataTable | `selectable` | 拿掉；有 `bulkActions` 就有勾選框，沒有 `bulkActions` 就沒有 |
  | DataTable | `copyText={fn}` | `copy={fn}` |
  | DataTable | `actionsWidth` | 拿掉；一律用量到的寬度 |
  | DataTable | `summary.unit` | 表格的 `unit` |
  | DataTable | `loadingRows` | 拿掉；Skeleton 的列數是 `pageSize`，最多 10 列 |
  | DataTable | 欄位的 `format: 'datetime'` | `format: 'dateTime'` |
  | Dialog | `tone="default"` | `tone="neutral"`，或不寫 |
  | FileUpload | 檔案的 `status: 'error'` | `status: 'danger'`（原因照舊寫在 `error`） |
  
  DataTable 沒有 `filters` 時，搜尋也會寫進網址並在開啟時讀回：有搜尋框的頁面網址會多出 `?q=…`，同一頁有兩個表格時各要給一個 `urlKey`（兩個表格用到同一個網址參數時，開發時會警告）。
  
  沒有搜尋框的 DataTable 不再讀寫網址的 `q`；伺服器渲染的頁面在網址帶有搜尋、篩選或排序時不再有 hydration 不一致。

### Patch Changes

- 5434051: DataTable 在寬螢幕的窄容器裡改成卡片時，過長的文字也有「顯示全部」（之前只有手機有，其他地方看不到完整內容）；`stickyFirst` 的表格改成卡片時，標題右邊不再有陰影。
- 6924045: 在放大的頁面裡（例如大螢幕的 ConsoleLayout）拖曳 DataTable 和 Markdown 表格的欄邊界、LayerGraph 的高度、Workbench 的邊界時，會跟著滑鼠走，不再偏移；DataTable 的欄寬也不會一開始拖就跳一段。Workbench 的邊界按 Enter 還原大小，Alt、Ctrl、⌘ 加方向鍵留給瀏覽器（例如 Alt ← 回上一頁），和其他分隔線一樣。
  
  DataTable 寬度小於 960 px 時，把欄拖寬不再讓整張表變成卡片：維持表格，超出時左右捲動。
- afad1a3: 欄寬、SplitPane、Workbench 和 LayerGraph 的分隔線共用同一份拖曳、點擊和鍵盤程式（`internal/divider`），畫面和行為不變。
- @seanyeh77/tokens@0.87.0

## 0.86.0

### Minor Changes

- 4f99785: 移除所有已棄用的 prop、型別和匯出。用到下面名稱的頁面要改寫，其他用法和畫面不變；讀者存在瀏覽器裡的選擇照舊讀得到。
  
  | 元件 | 移除的名稱 | 改寫成 |
  | --- | --- | --- |
  | （匯出） | `consoleZoom` | 不用改寫：ConsoleLayout 自己縮放；頁面要自己的縮放時自己計算 |
  | AppShell | `breadcrumb` | 頁面內容最上方放 `<Breadcrumb items={…} />` |
  | AppShell | `defaultPinned` | `defaultExpanded` |
  | TopBar | `breadcrumb` | 頁面內容最上方放 `<Breadcrumb items={…} />` |
  | SideNav | `onToggle` | `onCollapsedChange={(collapsed) => …}` |
  | SideNav | `pinned`、`onPinnedChange`、`onPin` | 刪掉；收合用 `collapsed` 和 `onCollapsedChange` |
  | SegmentedControl | `items`（`{ id, label, icon }`） | `options`（`{ value, label, icon }`），現在必填 |
  | SegmentedControl | 型別 `SegmentedItem` | `SegmentedOption` |
  | SettingsLayout | `toast` | 儲存後呼叫 `toast('已儲存', { id: 'saved' })`；AppShell 以外的頁面放一個 `<Toaster />` |
  | DataTable | `filter` | `filters={[…]}` |
  | DataTable | `widthKey` | `storageKey`（同一個名稱就沿用存過的欄寬和欄位） |
  | TreeList | `selectedId` | `value` |
  | TreeList | `onSelect(node)` | `onChange(id, node)` |
  | TreeList | `selected` | `values` |
  | TreeList | `onSelectChange` | `onValuesChange` |
  | ZoneMap | `selectedId` | `value` |
  | ZoneMap | `onSelect(zone)` | `onChange(id, zone)` |
  | Dialog | `onClose` | `onOpenChange={(open) => !open && close()}`；`modal={false}` 的 `onClose` 不變 |
  | Dialog | `titleId` | 刪掉，id 自動產生 |
  | Drawer | `onClose` | `onOpenChange={(open) => !open && close()}` |
  | Tour | `onClose(reason)` | `onOpenChange(open, reason)`；用 `useTour` 時傳 `tour.onOpenChange` |
  | NotificationBell | `onOpen` | `onSelect` |
  | Workbench | `id` | `storageKey`（同一個名稱就沿用存過的版面） |
  | Calendar | `focus` | `month`（跟著值換頁）或 `defaultMonth`（只決定一開始的月份） |
  | Select | `aria-label` | `label`，不想顯示時加 `hideLabel` |
  | Tag | `variant="forecast"` | `icon="trend-up" tone="info"` |
  | Tag | `variant="demo"` | `icon="info"` |
  | Tag | `variant="plain"` | 刪掉 |
  | Badge | `variant` | 刪掉 |
  | LayerGraph | `selected` | `value` |
  | LayerGraph | `onSelect` | `onChange` |
  | LayerGraph | `sizeLabel` | `labels.size` |
  | LayerGraph | `countLabel` | `labels.count` |
  | LayerGraph | `externalLabel` | `labels.external` |
  | LayerGraph | `sharedLabel` | `labels.shared` |
  | LayerGraph | `sharedMeta` | `labels.sharedMeta` |
  | LayerGraph | `useLabel` | `labels.use` |
  | LayerGraph | `inferredLabel` | `labels.inferred` |
  | LayerGraph | `inferredText` | `labels.inferredText` |
  | LayerGraph | `declaredLabel` | `labels.declared` |
  | LayerGraph | `declaredLegend` | `labels.declaredLegend` |
  | LayerGraph | `declaredText` | `labels.declaredText` |
  | LayerGraph | `listLabels`（`{ nodes, edges }`） | `labels.listNodes`、`labels.listEdges` |
  | LayerGraph | `heightKey`、`scrollKey` | `storageKey` |
  
  用分檔 CSS（`css/SettingsLayout.css`）又自己放 `<Toaster />` 的頁面，加上 `css/Toast.css`：SettingsLayout 不再帶著它。

  LayerGraph：id 是 `constructor`、`toString` 這類 JavaScript 內建屬性名稱的方框不再讓整張圖出錯；切換語言時，線上的預設文字（「推測」「{n} 次」）跟著換。

### Patch Changes

- @seanyeh77/tokens@0.86.0

## 0.85.2

### Patch Changes

- a973968: `styles.css` 和 `css/` 的檔案不含註解和縮排：`styles.css` 從 332 KB 變成 245 KB（gzip 從 70 KB 變成 38 KB），規則不變。Section 在寬度小於 480 px 時，摘要換到標題下面、完整顯示（這條規則之前被後面的規則蓋掉）。SplitPane 的寬度和其他元件用同一套儲存方式，同一個 `storageKey` 的面板會一起更新。Alert、Checklist、ZoneMap 在切換版面的那 1 px 不再出現兩種版面都不完整的情況。DataTable 的欄位加上或拿掉 `sign`、`secondary` 時，搜尋結果立刻更新；表格換成卡片時，「向右捲動」提示和右側的漸層不再多留一個影格；內部拆成多個檔案，用法不變。
- @seanyeh77/tokens@0.85.2

## 0.85.1

### Patch Changes

- 元件放在關著的分頁或面板裡（寬度 0）時，維持隱藏前的畫面，再打開不會閃一下：SplitPane、DiffView、LayerGraph、ConsoleLayout、LogView 的版面，SegmentedControl 和 Tabs 的選中記號，「向右捲動」提示。Workbench 隱藏時不再當成手機，讀者打開的面板不會被關掉。
- 90697bb: DataTable：卡片版面的表格暫時隱藏（關著的分頁、面板，寬度 0）再出現時維持卡片，不再閃一下變成表格並顯示「向右捲動」。
- @seanyeh77/tokens@0.85.1

## 0.85.0

### Minor Changes

- 新增 `AuthLayout`（第一次設定、解鎖這類整頁的置中卡片，`steps` 顯示設定精靈的進度）和 `PasskeyLogin`（用 passkey 登入或解鎖，也可以用登入碼）。`Stepper` 加 `compact`：「第 3 步，共 6 步」加一行步驟，名稱放不下時只留圓圈。DataTable 的卡片版面裡，欄名一律對齊值的垂直中間。`LoginCard` 改用 `AuthLayout`，外觀不變；自己的 CSS 選到 `.ui-loginpage`、`.ui-logincard`、`.ui-login-brand`、`.ui-login-title`、`.ui-login-submit` 時，改成 `.ui-authpage`、`.ui-authcard`、`.ui-auth-brand`、`.ui-auth-title`、`.ui-auth-btn`。

### Patch Changes

- @seanyeh77/tokens@0.85.0

## 0.84.0

### Minor Changes

- 深色主題改成純黑：頁面和卡片都是 `#000000`，灰階改成中性灰，側欄和頂部列是 `#0d0d0d`。卡片和浮層靠 1 px 框線分開，框線在 `shadow-card`、`shadow-overlay` 裡：自己寫的卡片只用 `surface` 底色時，在深色會看不到邊界，要加上 `box-shadow: var(--shadow-card)`。深色表格不再有斑馬紋，滑過列用 `surface-sub`。

### Patch Changes

- Updated dependencies
  - @seanyeh77/tokens@0.84.0

## 0.83.1

### Patch Changes

- DataTable 卡片版面：卡片裡的 TextField、Select 和值的欄位一樣寬，右緣對齊勾選框。窄螢幕上不再被 220 px 的最小寬度撐出卡片右緣。
- @seanyeh77/tokens@0.83.1

## 0.83.0

### Minor Changes

- DataTable：欄位標題一律靠左（數字欄也是，數字仍靠右）；只有勾選框的欄，勾選框在格子正中間；格子裡的 TextField、Select 填滿欄寬。新的欄選項 `headerCheck: { checked, onChange, label }`：欄標題的三態勾選框，在標題右端、和各列的勾選框對齊，自動欄寬和拖曳欄寬的下限（`aria-valuemin`）都容得下欄名、12 px 和勾選框；卡片版面在卡片清單最上面有灰底的標題列（表頭的底色和下緣線），每欄一行（`label` 在左、勾選框在右），卡片裡的勾選框靠右，和輸入框右緣、上方那一行對齊；卡片裡值是控制項時欄名垂直置中。新型別 `DataTableHeaderCheck`。
- 頁面區塊在每個寬度同一個底色：Page、Grid 裡的 Card 在手機上也沒有框、在頁面底色上、上方一條線（和桌面相同），不再在 600 px 從 `surface` 變成 `bg`。KpiCard、SettingsSection、Alert、DangerZone、設定頁的 Card 和 KpiCard 同一個 Grid 的 Card 在手機上仍是貼齊螢幕左右的 `surface` 區段。
  
  DataTable 的卡片版面在 Page、Grid 裡沒有框的 Card 中有自己的框：和表格版面一樣 1 px 邊框、`radius-md` 圓角，不再是直角。

### Patch Changes

- @seanyeh77/tokens@0.83.0

## 0.82.1

### Patch Changes

- CodeEditor：CodeMirror 的樣式改寫進 `document.adoptedStyleSheets`，不再在 `<head>` 加 `<style>`，CSP 為 `style-src 'self'` 的頁面不會擋掉編輯器的版面樣式。
- @seanyeh77/tokens@0.82.1

## 0.82.0

### Minor Changes

- 新元件 ChoiceCard（用卡片選一個，選中時強調色框加打勾）和 StatEquation（結果大字、算式在下面一行）；KpiCard `size="hero"`（一頁最重要的數字，數字在上、整寬面積圖在下）。
- 程式碼的兩套底色：CodeView（和 CodeEditor、DiffView）預設跟頁面主題，`codeTheme="contrast"` 或頁面的 `data-code-theme="contrast"` 改成深黑與淺白。新 token `code-contrast-*`。
- 新元件 CodeEditor（CodeMirror 6）：上方檔名、語言、「重設」「複製」和頁面的按鈕；下方游標位置和錯誤數；`errors` 把編譯錯誤標在那一行（淡紅底、訊息在行尾）。CodeMirror 在另一個檔（`codemirror.js`，沒有 build step 的頁面放在 bundle.js 旁邊），用到時才載入。
- DataTable `details={(row) => [{ label, value }]}`：列下方的短細節，點列或展開箭頭打開，可以同時開多列；卡片上是「顯示細節」。
- 新元件 DiffView：兩個版本的程式碼差異。寬度 720 px 以上左右並排、窄時上下合併；行裡改到的字加深；沒改的段落只留前後 3 行。和 CodeView 同一套底色（`codeTheme`）。

### Patch Changes

- Updated dependencies
  - @seanyeh77/tokens@0.82.0

## 0.81.0

### Minor Changes

- DataTable 排行榜：欄位 `better`（點標題第一下把好的排前面）、`standing`（長條、數字、單位、名次對齊）；表格 `place`（名次欄）、`isMine`／`mineLabel`（讀者自己的列，捲出畫面時貼在底部）、`holdOrder`（更新時列不跳，↑n／↓n 加「重新排序」）、`sort`／`onSortChange`（由頁面控制排序）、`cards={false}`（窄的地方改成較密的表格左右捲動）。
- AppShell 的側邊欄拿掉圖釘按鈕，左下角只留一個按鈕：收合時「展開側邊欄」，側邊欄固定在內容旁邊（208 px）；展開時「收合側邊欄」，回到 72 px 的圖示列（滑過或 Tab 移進去時展開，疊在內容上）。
  
  - AppShell 的 `defaultPinned` 改名 `defaultExpanded`，舊名稱仍可用，開發時 console 提醒。
  - SideNav 的 `pinned`、`onPinnedChange`、`onPin` 不再有作用，開發時 console 提醒；新的 `overlay` 讓疊在內容上的側邊欄按鈕寫「展開側邊欄」。
  - 存過的選擇照舊：釘選且展開的人看到展開；沒釘選、或釘選後收合的人看到收合（滑過時會展開）。

### Patch Changes

- @seanyeh77/tokens@0.81.0

## 0.80.0

### Minor Changes

- 新元件 Checklist：分組的檢查項目，每列 Badge 狀態、名稱、一句結果和「看原因」「看輸出」，每組和全部有通過數和分段條，即時更新。觸控裝置上的放大點擊範圍不會再因為頁面自己的 CSS 拿掉按鈕的 position（`all: unset`、`position: static`）而蓋住整頁。guidelines 的單位例子加上 µs。

### Patch Changes

- @seanyeh77/tokens@0.80.0

## 0.79.1

### Patch Changes

- DataTable：有 onRowOpen 時，列裡的 Select（按鈕和選項）、Switch、RadioGroup 這類控制項，以及從列打開的浮層裡的點擊，不再開啟那一列。Select：打開時不插入 inline <style>，CSP 只允許自己樣式表（style-src 'self'）的頁面不再報錯。
- @seanyeh77/tokens@0.79.1

## 0.79.0

### Minor Changes

- FloorPlan：`selectEmpty` 的空分區給了 `tone`（warning、danger）時，有警示外框、標籤上的警示圖示與狀態字，螢幕閱讀器念出狀態；仍不顯示數字。

### Patch Changes

- @seanyeh77/tokens@0.79.0

## 0.78.0

### Minor Changes

- FloorPlan：`borders="strong"` 用 line-strong 畫每個分區的外框；`selectEmpty` 讓沒有數值的分區也能滑過、聚焦、選取，只顯示名稱。預設行為不變。

### Patch Changes

- @seanyeh77/tokens@0.78.0

## 0.77.0

### Minor Changes

- SideNav、AppShell 的 `account`：側邊欄底部的帳號區（頭像、名稱、角色，選單往上打開；收合時只剩頭像）。Menu 的 `text`（文字加向下箭頭的按鈕）、`trigger`（自己的按鈕內容）、`header`、`side`。規則：頂部列最多一個「更多」。

### Patch Changes

- @seanyeh77/tokens@0.77.0

## 0.76.0

### Minor Changes

- LayerGraph：新的狀態 `locked`（未解鎖）：鎖的標記、名稱淡色、不加刪除線。

### Patch Changes

- @seanyeh77/tokens@0.76.0

## 0.75.1

### Patch Changes

- FloorPlan：分區的標籤優先於組名。組名在標籤之後放，換位置、截短或不寫，不再讓主要分區在手機大小的圖上失去標籤；組名之間也互相避開。
- @seanyeh77/tokens@0.75.1

## 0.75.0

### Minor Changes

- Grid：左右的欄距至少 24 px，不跟著密度縮小（緊湊 8 px、標準 16 px 都變 24 px），兩張沒有框的卡片的文字不會讀成一行；上下的區塊間距不變。
- 浮層（Dialog、Drawer、Menu、Toast 等）自己帶字色、字型和 color-scheme，不受主機頁面的 body 規則影響。initTheme、themeScript：使用者沒選過主題時沿用主機已設的 data-theme。LayerGraph 的 `statusLabels`。

### Patch Changes

- @seanyeh77/tokens@0.75.0

## 0.74.0

### Minor Changes

- LogView：選填的 `wrap`，長的行換到下一列，不左右捲動；時間或行號對齊第一列，接續的列縮排並有細線。虛擬捲動照常。
  LayerGraph 的 README：狀態一律用 `status`，不用 `tag` 代替。

### Patch Changes

- @seanyeh77/tokens@0.74.0

## 0.73.1

### Patch Changes

- Tabs 的 README 加上「什麼時候用分頁」；guidelines：預設把內容列出來，三個條件都成立才用分頁。
- @seanyeh77/tokens@0.73.1

## 0.73.0

### Minor Changes

- Stepper：有順序的流程。橫向一行圓圈和標題，目前這一步在下方寫出說明和動作；自己的寬度小於 560 px 時改成直向清單。狀態：完成、目前、未開始、不適用、未解鎖。圓圈裡的數字在正中間。

### Patch Changes

- @seanyeh77/tokens@0.73.0

## 0.72.1

### Patch Changes

- 7769e9f: guidelines：元件的分工（側邊欄、Tabs、Stepper、表格、Drawer、Card、Section）併入「選元件看用途」。
- @seanyeh77/tokens@0.72.1

## 0.72.0

### Minor Changes

- SideNav：選中的頁面整列灰底，保留左邊的強調色線。guidelines：Dashboard 先放現在要處理的事，再一排 KpiCard；主要動作用按鈕。

### Patch Changes

- @seanyeh77/tokens@0.72.0

## 0.71.0

### Minor Changes

- LogView：即時的程式輸出，用 CodeView 的外框、標題列（只有圖示的複製、下載）和行號欄，一律是深色終端機；跟隨最新的行，往上捲時浮出「回到最新」；左欄是經過的時間或行號（`gutter`），錯誤行標紅；去掉 ANSI 色碼；虛擬捲動；複製與下載。新 token `log-bg`、`log-ink`、`log-muted`、`log-line`、`log-error-bg`、`log-error-ink`。`ui check` 不把 LogView 和 `samp` 裡以 `#` 開頭的行當成沒轉換的 Markdown。
  
  LayerGraph：方框的 `status`、`statusText`、`progress`（等待中、執行中、通過、失敗、已略過）；任何線都能有 `label`；`nameLines={2}` 讓長名稱換行；`timelineBelow` 在窄的外框改成直向時間軸；同一個空隙裡的橫線平分高度，箭頭不和上一排出去的線接成一條。CodeView 和 LogView 共用複製按鈕的程式。

### Patch Changes

- Updated dependencies
  - @seanyeh77/tokens@0.71.0

## 0.70.0

### Minor Changes

- - eslint `ui/no-special-chars`：改用 Unicode 分類判斷（擋 ①、全形「＋＝／～」、彎引號等；全形中文標點、° ‰ ² ³、減號 − 可以用）；recommended 也套用到 .ts、.js，沒有 JSX 的檔案檢查所有字串，有 JSX 的檔案另外檢查 label、title 這類屬性和 toast()、announce() 的文字；`all: true` 檢查全部。
  - 新元件 `StatusGlyph`（`kind`: warning、up、down、done）：和元件內部一樣的警示、漲跌、完成圖示，給頁面自己的文字用。
  - `ui check`：檔案改從暫時的 http 伺服器打開（不再用 file://，模組腳本和 fetch 可以正常運作）；新增 `--dir dist` 檢查建置好的資料夾（伺服器只回應本機的位址，不給 `.env`、`.git` 這類隱藏檔，不跟著指到資料夾外的符號連結，不服務根目錄或家目錄）；找不到 Playwright 的 Chromium 時改用系統上的 Chrome 或 Chromium；特殊字元檢查和 lint 規則相同。
  - FloorPlan：引出的膠囊不再蓋在先畫好的引出線上；`labelPriority` 的說明補上引出膠囊的順序。DataTable：說明窄寬度自動變卡片。

### Patch Changes

- @seanyeh77/tokens@0.70.0

## 0.69.0

### Minor Changes

- 不用特殊字元：凡是可以用文字、數字、ASCII 標點或圖示取代的字元都不用（全形中文標點、° % ‰、畫面上的減號「−」除外）。元件裡的 ⚠ ▲ ▼ ✓ › → 改成 Phosphor 圖示；InfoLine、PageHeader、ProjectSwitcher、TreeList 的「·」改成畫出來的圓點（複製出去是逗號）；空值「—」改「-」，範圍「–」改「至」，「≥／≤」改「以上／以下」，排序面板的「…」拿掉，`format.path` 的省略改成「...」，Mac 按鍵寫 Cmd。新 eslint 規則 `ui/no-special-chars`；`ui check` 檢查畫面文字和名稱裡的特殊字元。

### Patch Changes

- @seanyeh77/tokens@0.69.0

## 0.68.0

### Minor Changes

- FloorPlan：引出線不再交叉，也不穿過其他標籤；引出的膠囊優先放在沒有其他分區的地方；`labelPriority` 大於 0 的分區框內放不下時先試有名稱的引出膠囊，再縮成只有數值；「⚠ 26.8」這種數值膠囊的空格寬度算對，文字不再貼到框；文件補上標籤的放置規則。

### Patch Changes

- @seanyeh77/tokens@0.68.0

## 0.67.0

### Minor Changes

- SettingsRow：ThemePicker、AccentPicker、Select、Checkbox 和其他有標題的欄位放進 SettingsRow 時，欄位自己的標題自動只給螢幕閱讀器，名稱只出現一次；選項類欄位的列不再是 `<label>`（點文字不會選到第一個選項）。AccentPicker 的「輸入 # 加 6 碼」只在色碼格式錯誤時出現。

### Patch Changes

- @seanyeh77/tokens@0.67.0

## 0.66.0

### Minor Changes

- DataTable 手機卡片：`phoneSecondary` 在卡片上取代 `secondary`（不再多一行），重複卡片上的欄位時開發時警告；只有一個 `rowActions`（「⋯」）時放在標題那一行的最右邊，和狀態同一行；第一欄是數字、日期、ID 或有 `mobile` 位置時改用主要文字欄當標題（也可以給 `mobile: 'title'`）。

### Patch Changes

- @seanyeh77/tokens@0.66.0

## 0.65.0

### Minor Changes

- DataTable：表格寬度小於 960 px 又放不下各欄的最小寬度時（設定頁、側邊面板），依表格自己的寬度改成卡片版面，不再把主要文字欄壓成每行兩三個字；主要文字欄最小 200 px。有 `onReorder` 時沒有依欄位排序（沒有「排序」按鈕，欄標題不能排序）。`secondary` 第二行換行，不再截斷；篩選條件的 chip 滑過顯示全文。

### Patch Changes

- @seanyeh77/tokens@0.65.0

## 0.64.0

### Minor Changes

- - 新元件 BarList：排行清單（名稱、金額、比例和下方細長條，淡色底軌，大於 0 至少 4 px），`colors="category"` 和 DonutChart 同一套顏色，可以點（`value`、`onChange`）。
  - DataTable、TreeList：`onReorder`，拖曳把手（滑過或聚焦時出現，觸控螢幕一直顯示，只有把手能開始拖曳）或鍵盤（空白鍵拿起、↑ ↓ 移動、TreeList 的 ← → 改上層、空白鍵放下、Esc 取消）調整順序；TreeList 拖曳時往右 24 px 變成子項目，父項目帶著子項目一起移動。
  - FloorPlan：放不下的標籤先在區域內沿長軸平移，再改成只有數值的小膠囊，最後放在旁邊加引出線；超過上限的膠囊更醒目並畫在最上層；滑過引出的膠囊時標出對應區域。

### Patch Changes

- @seanyeh77/tokens@0.64.0

## 0.63.0

### Minor Changes

- - BarChart、LineChart：`format="compact"` 只縮寫 y 軸，滑過的數值卡片、念出的數值和表格寫完整數字；新增 `currency`（「NT$ 191,400」）、`onSelect(label, series)`（點擊或 Enter 開啟那一項）；兩組以上時圖例可以點，隱藏或顯示那組（至少留一組）。
  - SettingsLayout：分類加 `group`，左側清單顯示分組標題。
  - FloorPlan：「⚠」膠囊不再比文字窄（符號的寬度估計改成 1.1 em）。

### Patch Changes

- @seanyeh77/tokens@0.63.0

## 0.62.0

### Minor Changes

- 收支顏色：新增 `setMoneyColors('expense-red' | 'income-red')`（預設支出紅、收入綠），會記住並由 `initTheme`、`themeScript` 在第一次繪製前套用；`income`、`expense` 跟著對調，Change `kind="money"`、DataTable `sign: 'money'`、圖表 `signColors` 和頁面自己用 `var(--income)` 的地方都會換。新 token `money-red`、`money-green`（不要直接用）。`setMarketColors` 也會記住選擇並在第一次繪製前套用；新增 `storedMoneyColors()`、`storedMarketColors()`。

### Patch Changes

- Updated dependencies
  - @seanyeh77/tokens@0.62.0

## 0.61.0

### Minor Changes

- 時區：新增 `setTimeZone('Asia/Taipei')`，`format` 的日期、時間、相對時間和 DataTable、DatePicker、DateRangePicker、Calendar、RelativeTime、TreeList 都以這個時區顯示（沒有設定時是瀏覽器的時區）。`'2026-11-30'` 只有日期的字串在任何時區都顯示成那一天（DataTable 的日期欄原本在 UTC−8 顯示成前一天）。`format.date` 等也收字串；新增 `toDate`、`dayOf`。設了時區時，自己做的日期用 `dayOf(2026, 10, 30)` 而不是 `new Date(2026, 10, 30)`。

### Patch Changes

- @seanyeh77/tokens@0.61.0

## 0.60.0

### Minor Changes

- - DataTable：`mobile: 'status'` 的欄在手機卡片不顯示 `secondary`；只給 `onRowOpen`、沒有 `rowHref` 時編譯不過（加上 `rowHref`，用 Drawer 編輯時給 `?id=…` 這種網址）。
  - eslint：新規則 `use-format`（`toFixed`、`toLocaleString`、`Intl.*Format`、手寫的 `NT$`、`US$`、用 `getMonth()` 拼的日期、手寫正負號，改用 `format`）和 `row-open-needs-href`；`no-native-controls` 也檢查 `createElement('button', …)`、`h('button', …)`。升級後先跑一次 lint，把抓到的地方改用 `format`。
  - `ui check --clicks`：點每個看起來能點的元素，列出點了沒反應的和點了出錯的。

### Patch Changes

- @seanyeh77/tokens@0.60.0

## 0.59.0

### Minor Changes

- 67a46cb: 密度：`setDensity('auto' | 'comfortable' | 'standard' | 'compact')`（存起來，`initTheme`、`themeScript` 套用），區塊內距 `card-padding`、區塊間距 `block-gap`、標題到內容 `title-gap` 一起變：標準 16／16／8 px、緊湊 12／8／4、寬鬆 24／24／12。沒選過時依裝置：觸控標準、滑鼠緊湊。
  
  頁面的區塊（Page、Grid 裡的 Card、KpiCard、SettingsSection）：手機上是貼齊螢幕左右的區段，沒有陰影和圓角，中間 8 px 頁面底色；桌面上 KPI 仍是卡片，其他 Card 沒有框，上方一條線。
  
  遷移：桌面預設變成緊湊（用滑鼠時），要維持原本的間距就呼叫 `setDensity('standard')`。Card 不在 Page 或 Grid 裡時樣子不變。
  
  同一個 Grid 裡有 KpiCard 時，Card 保留卡片框（同一列一種樣子）。手機上 Alert 和 DangerZone 也是區段。DonutChart 圖例、選單、Select、SideNav 等的列補上 `box-sizing: border-box`，在沒有內距的容器裡不再超出。

### Patch Changes

- Updated dependencies [67a46cb]
  - @seanyeh77/tokens@0.59.0

## 0.58.0

### Minor Changes

- cf2ae50: 區塊間距縮成一半：`block-gap` 從 32 px 改成 16 px，手機從 16 px 改成 8 px；Grid 左右的欄距也改用 `block-gap`（原本 24 px），卡片上下左右的距離一樣。Page、Grid、SettingsLayout 都跟著改。

### Patch Changes

- Updated dependencies [cf2ae50]
  - @seanyeh77/tokens@0.58.0

## 0.57.1

### Patch Changes

- 3a12ead: DonutChart：中間的總數比圓圈的洞寬時，字縮小（最小 12 px），還是放不下就寫成縮寫（「NT$ 124.6 萬」），不再壓到圓環上；無障礙表格最後多一列「合計」。
- @seanyeh77/tokens@0.57.1

## 0.57.0

### Minor Changes

- 7302c88: `format.money` 在繁體中文寫外幣時加國別前綴和幣別的小數位：`US$ 2,980.00`、`HK$ 120.50`、`¥ 2,980`（原本是 `$2,980`）。DataTable 欄位加 `phoneSecondary`：只在手機卡片顯示的第二行。新元件 `InfoLine`：一行用「 · 」隔開的短資訊，每段不從中間斷行。
  
  遷移：比對外幣金額字串的地方，改成新的寫法。

### Patch Changes

- @seanyeh77/tokens@0.57.0

## 0.56.0

### Minor Changes

- 新元件 DonutChart：一個總數分成幾部分，最多 6 塊加「其他」，中間寫總數，圖例寫金額和比例；給 `value` 和 `onChange` 時可以點一塊或圖例下鑽。BarChart 支援多組資料：`labels` 加 `series` 並排，`stacked` 堆疊，`line` 疊一條線（可以是負的），負數畫在 0 下面，`signColors: 'market' | 'money'` 依正負上色；原本的 `data` 寫法不變。LineChart 一組資料的 `color` 可以是 1 到 7，或 `'market'`（依期初期末用市場漲跌色）。

### Patch Changes

- @seanyeh77/tokens@0.56.0

## 0.55.0

### Minor Changes

- 848c7ad: 新色票：圖表類別色 `chart-5`（紫）、`chart-6`（玫瑰）、`chart-7`（橄欖）；收入 `income`、支出 `expense`；市場漲跌 `market-red`、`market-green`，經由 `market-up`、`market-down` 使用（預設紅漲綠跌，`setMarketColors('green-up')` 改成綠漲紅跌）。
  
  新元件 `Change`：帶正負號、依正負上色的數字（市場漲跌加 ▲ ▼，或收入支出）。KpiCard 的 `direction` 加 `'market'`：變化用市場色，寫「（上漲）」「（下跌）」。DataTable 欄位加 `sign: 'market' | 'money'`。
- aa6919d: Grid：拉成一樣高時（等寬 Grid 預設，或 `align="stretch"`），一欄裡用 Page 疊的卡片平分多出來的高度，那一欄和旁邊對齊，下一個區塊離兩欄的距離都是 `block-gap`（600 px 以上）。

### Patch Changes

- Updated dependencies [848c7ad]
  - @seanyeh77/tokens@0.55.0

## 0.54.1

### Patch Changes

- 73a3a67: DataTable：在 SettingsSection 裡的表格，手機上不再多一層卡片陰影；`views` 的分頁在手機和觸控螢幕上 48 px 高；排序面板的方向選項改成系統的按鈕（`ui check` 不再當成原生控制項）；「清除全部」這類連結按鈕至少 24 px 高（WCAG 2.5.8）。篩選、排序、選單、選擇器這些浮出的面板改成固定定位、最高到視窗剩下的空間，太高時在面板裡捲動，不會讓整個頁面變長（AppShell 自己捲動主區）。
- @seanyeh77/tokens@0.54.1

## 0.54.0

### Minor Changes

- 視覺調整：深色主題的底色分層更清楚（頁面 #292725、側邊欄 #34312e、卡片 #393632、浮起 #413d38），陰影減輕；深色的強調色、成功、注意、危險色改成較柔和的色（強調色 #92abeb，按鈕底色和文字色相同）。圓角 `radius-sm` 8 px、`radius-lg` 12 px；側邊欄 208 px；次要文字 `text-small` 12 px；頁面標題 24 px（`text-h3`，手機 20 px），卡片和區段標題 18 px，表格文字 14 px。新 token `line-soft`：表格列之間較淡的分隔線。
  
  遷移：依賴固定尺寸的地方（240 px 側邊欄、13 px 小字、14 px 卡片圓角）改成讀 token；自己用 `setAccent` 的頁面在深色會得到和文字同色的按鈕底色。
  
  `ui check`：工具提示、圖表和平面圖的游標提示有陰影，不再被當成卡片裡的卡片。

### Patch Changes

- Updated dependencies
  - @seanyeh77/tokens@0.54.0

## 0.53.0

### Minor Changes

- 區塊之間的距離一致：新 token `block-gap`（32 px，手機 16 px），Page、Grid 的列距（含手機上收成一欄）、Grid 裡的 Page、SettingsLayout 都用它，同一頁上下相鄰的兩個區塊距離一定一樣。手機上 Page 從 32 px 改成 16 px，桌面 Grid 的列距和 Grid 裡的 Page 從 24 px 改成 32 px；Grid 左右的欄距維持 24 px。token 可以有手機值（tokens.json 的 `phone`）。
  
  `ui check` 新增檢查：同一欄上下相鄰的區塊距離不只一種時失敗。eslint 新規則 `ui/no-custom-block-gap`（recommended 裡是 error）：Page 或 Grid 裡自己設 `gap`、`margin` 的包裝元素。
  
  遷移：拿掉在 Page、Grid 之間自己加的 `gap`、`margin`，多張卡片上下排改用 Page（Grid 的一欄放一個 Page）。

### Patch Changes

- Updated dependencies
  - @seanyeh77/tokens@0.53.0

## 0.52.1

### Patch Changes

- DataTable：手機卡片裡有第二行（`secondary`）的數字欄改成靠左、和欄名同一行，和其他數字對齊（原本靠右、往下偏）。只給 `onRowOpen` 沒給 `rowHref` 時，開發模式警告列點不開，請一起給 `rowHref`。README 補上 `action` 用短的動詞。
- @seanyeh77/tokens@0.52.1

## 0.52.0

### Minor Changes

- 負數改用減號「−」（U+2212）：`format.number`、`percent`、`compact`、`money` 和經過它們的元件（DataTable、KpiCard、圖表、ZoneMap、FloorPlan 等）都顯示「−0.2」「−NT$ 1,280」，螢幕閱讀器念「負」。新的 `plainMinus(text)` 把它換回「-」：DataTable 的複製和在表格裡選取後複製會自己換，試算表和程式照樣讀得到數字。
  
  遷移：頁面或測試裡比對 `format` 輸出的地方，把「-」改成「−」；自己把數字放到剪貼簿或檔案時，先經過 `plainMinus`。

### Patch Changes

- @seanyeh77/tokens@0.52.0

## 0.51.0

### Minor Changes

- ZoneMap、FloorPlan：分區的 `signed` 讓差值的正數寫成「+1.1 °C」，螢幕閱讀器也念出正負；四捨五入成 0 的不加符號。FloorPlan：分區的 `labelPriority` 決定誰先拿到標籤的位置，選取中的分區一律最先；`defaultView` 和 `onViewChange`（`{ x, y, zoom }`）讓重新掛載的平面圖停在原來的視角；分區的 `tooltip` 是提示裡多出的幾行，螢幕閱讀器也會念。文件寫明 `label` 點和外框同一個座標，建議用 polylabel 算。

### Patch Changes

- @seanyeh77/tokens@0.51.0

## 0.50.1

### Patch Changes

- ConsoleLayout：沒有 `bottom` 時不再留一列空的底列和它上方 12 px 的間距，主視覺一直到底，和側欄對齊。
- @seanyeh77/tokens@0.50.1

## 0.50.0

### Minor Changes

- ConsoleLayout：版面寬度小於 1100 px 時排成一欄可以捲動的長頁（原本是 600 px）；新 prop `stackedBelow`（預設 1100）和 `mode`（`'auto'`、`'console'`、`'stacked'`）。排成一欄時 KPI 全部排在標題下面、側欄卡片放得下就並排、不放大。全螢幕版面的頂列放不下時換行，不再超出版面。`extras` 改成側欄放得下才顯示，`minHeight` 改成選用。放大倍數的高度不超過視窗高度。側欄、主視覺卡片和底列裡只給螢幕閱讀器的文字不再讓整頁多捲動。
  
  FloorPlan、LineChart 等圖表、DataTable、Markdown 表格、SplitPane、SideNav、CodeView、EmptyState 在 ConsoleLayout 放大後照常量尺寸（FloorPlan 的標籤不再錯位、被裁切）。
  
  遷移：想維持 600 px 才排成一欄的頁面傳 `stackedBelow={600}`。`extras` 的 `minHeight` 可以拿掉，改由卡片的實際高度決定；留著也可以。側欄卡片不要設 `flex: 1` 或 `min-height: 0`。

### Patch Changes

- @seanyeh77/tokens@0.50.0

## 0.49.0

### Minor Changes

- 3008ab7: 新元件 FloorPlan：多邊形平面圖。分區是任意外框（MultiPolygon，公尺，y 向上；L 形、凹形、分成好幾塊、有洞），欄位沿用 ZoneMap 的 `Zone`（`area` 換成 `outline` 和 `label`），另有 `emphasis: 'muted'`、`groups`、`shell`、`edges`、圖例的 `warn` 和 `limit`。標籤依優先序放置，放不下改用膠囊或只在提示裡；可以用滾輪、雙指、拖曳、按鈕和鍵盤縮放平移；支援 `fill`。ZoneMap 的熱度範圍與文字改由共用的程式算出，畫面不變。

### Patch Changes

- @seanyeh77/tokens@0.49.0

## 0.48.3

### Patch Changes

- LayerGraph 在網頁字型載入後重新排版（繞線、方框寬度、加開的間距），結果不再取決於字型何時載完；縮放比例改變後重新量右緣漸層和「向右捲動」。InlineCode `look="location"` 在 DataTable 手機卡片裡比值的那一欄寬時，用「…」截斷資料夾、留下檔名和行號，截斷時滑過、點一下或焦點顯示完整路徑，連結名稱仍是完整路徑。
- @seanyeh77/tokens@0.48.3

## 0.48.2

### Patch Changes

- DataTable 被截斷的長文字儲存格（可以 focus、帶 Tooltip）點擊範圍至少 24 px 高（WCAG 2.5.8），頁面把行高設在 24 px 以下時也一樣：上下 padding 補足、負 margin 抵銷，行高和列高不變。表格裡的 InlineCode `look="location"` 連結上下加 4 px padding，點擊範圍約 25 px，行高不變、畫面看不出來。
  
  `ui check`：24 px 檢查的鄰近目標只算看得到的部分，被儲存格或其他 `overflow` 裁掉的連結不再算成旁邊儲存格的鄰居；打開分頁、分類和選單後的狀態改成淺色和深色都檢查（原本只在淺色，所以分頁後面的問題只在淺色回報），狀態截圖檔名改成 `<name>-<width>-<theme>-<state>.png`。
- @seanyeh77/tokens@0.48.2

## 0.48.1

### Patch Changes

- Workbench 的英文句子不再把區塊名稱的大寫形式放在句中：「Move this tab to the side bar」「Hide the side bar」「Drop to move to the panel」，句首仍是「Side bar width」「Panel height」。每個區塊名稱多一個句中的寫法（`'句中::右側欄': 'side bar'`、`'句中::下方面板': 'panel'`、`'句中::檔案總管': 'Explorer'`），句子自己加 the，名稱不加冠詞。用 `addMessages` 改區塊名稱時，原 key 是單獨或句首的寫法，`句中::` 加原 key 是句中的寫法；只給原 key 時兩處都用它，和之前一樣。
- Workbench：桌面上檔案總管和右側欄的邊界點擊範圍從 8 px 加大到 24 px（WCAG 2.5.8），往主畫面那一側延伸 16 px，只在主畫面旁邊，不蓋到兩側的列、主畫面上方列的按鈕和下方面板的分頁列。看得到的線和把手不變。
- @seanyeh77/tokens@0.48.1

## 0.48.0

### Minor Changes

- 8c8aeea: codemap 回報的五項修正：
  
  - Workbench：`views` 或 `defaultLayout` 每次繪製都是新陣列時不再無限重繪（React #185）。版面只看 view 的 `id` 和 `defaultLayout` 的內容；`onLayoutChange` 只在版面內容改變時呼叫，可以直接傳 state 的 setter；分頁列的指示線位置不變時不再更新。
  - Workbench：桌面下方面板上緣的邊界點擊範圍往上延伸到 24 px（WCAG 2.5.8），不蓋住面板的分頁列。
  - 新增 `useFilePicker({ accept, multiple, onPick })`，回傳 `{ open }`：從 Button 的 `onClick` 或 Menu 項目的 `onSelect` 打開檔案選擇，hook 自己管隱藏的 `<input type="file">`。
  - `no-native-controls`：有 `hidden` 屬性的 `<input>` 不算；`<input type="file">` 的訊息提到 `useFilePicker`。
  - `ui check`：句子裡的 Term（`variant="inline"`，或旁邊有文字的預設樣式）和句子裡的連結一樣不算觸控目標，旁邊的文字在其他元素裡也一樣；「卡片外的文字」用 `overflow` 是 `hidden` 或 `clip` 的元素裁過、看得到的範圍量，`text-overflow: ellipsis` 截斷的文字不再被回報。

### Patch Changes

- @seanyeh77/tokens@0.48.0

## 0.47.2

### Patch Changes

- 95ea86e: DataTable 手機卡片：勾選框和狀態 Badge 置中在標題的第一行（原本高 4 到 8 px）；批次列在手機上多了「全選」勾選框，和列的勾選框同一欄，「已選 n 筆」和列的標題對齊；卡片不會左右捲動，所以框裡有超出寬度的內容時也不再出現右側漸淡和「左右滑動」（`useScrollHint` 只看真的會左右捲動的框）。
- @seanyeh77/tokens@0.47.2

## 0.47.1

### Patch Changes

- 9055a12: DataTable：`loading` 時 `relative` 欄的載入條和 `dateTime` 同寬（184 px），資料載入後欄寬不再跳動；手機卡片在第一欄是 `mono` 的 ID、表格又有主要欄時，改用主要欄當標題，ID 變成一行欄位。TextField：點前綴、後綴或單位文字會聚焦輸入框。`ui check`：file:// 頁面的字型被 CORS 擋下時不算 console 錯誤，改成一行 note，提醒用 http 開頁面才載得到字型。
- @seanyeh77/tokens@0.47.1

## 0.47.0

### Minor Changes

- 481235c: 小修正：KpiCard `unit="%"` 沒給 `decimals` 時顯示 1 位小數；Checkbox 和 RadioGroup 的文字換行時方框對齊第一行；MultiSelect 的「清除」可以用 Tab 移到；`CodeText` 和元件說明裡的貨幣和數字之間（「NT$ 1,280」）也用不換行空格；Alert 的 ✕ 和動作按鈕同一條中線、右緣對齊沒有 ✕ 時的按鈕；Badge 新增 `paused`（已暫停，`warning`）。
- bac70a8: TextField 新增 `prefix`（框的開頭，例如「NT$」）、`suffix`（框的結尾，例如「元」）和 `unit`（緊接在輸入的字後面，例如「GB」），都是灰字並跟著說明念出；原生的 `prefix` 屬性從型別移除，寫錯時編譯不過。
- acd850a: 新增 `themeScript`：server render 的頁面放在 `<head>` 的 inline script，第一次繪製前就套上記住的主題和強調色，不再先閃一下淺色或預設強調色。

### Patch Changes

- 122d806: DataTable `loading`：欄寬照載入後的規則量，標題不再被截斷，載入條依格式取常見寬度（例如 `dateTime` 184 px），資料到了版面不跳動；載入中不顯示舊的「第 1–10 筆，共 24 筆」和頁碼。`mono` 欄（ID、hash）不再當主要欄。
- bd4212e: EmptyState：手機上說明超過 2 行時整塊（標題、說明、步驟、按鈕）一起靠左，2 行以內全部置中，不再只有說明靠左。
- 41d01e7: Graph 的說明：比外框寬時只捲動 `svg`，圖例放在捲動容器外，不跟著捲走。DataTable 手機卡片的日期和時間在放得下時各自不換行，放不下時（320 px 加大文字間距）才在裡面換行，不再超出卡片。
- f0bb1d2: Icon：server render 和 hydrate 只用 `preloadIcons` 載入過的圖示。server 匯入整個套件、瀏覽器只打包用到的模組時，兩邊的 markup 一樣，不再 hydrate 失敗（React #418）；元件固定的圖示在 hydrate 後立即補上。有 server render 的頁面要讓首屏圖示出現在 server 的 HTML 裡，就在 server 和瀏覽器 await 同一組 `preloadIcons`。
- 2ca3d57: LoadingBar：減少動態效果時改成靜止的強調色斜紋，和軌道至少 3:1（半透明的整條不到 3:1）。
- 56a842b: MobileTabBar：選中的膠囊上下置中在圖示上，不再壓到下方的文字。
- f890a81: AGENTS.md（套件裡的 `docs/agents.md`）釘住的版本在每次發布時自動更新成新版本。
- 6e8a185: 同一列一種字級：EventTimeline 的時間和說明同大小，做的人不再被拆開換行（「系／統」）；DataTable 列裡的程式碼和路徑連結用列的字級（Geist Mono）；手機卡片的欄位名稱對齊值的基線。
- fafe0c5: Tabs：強制色彩模式下選中的底線用 `Highlight`、基準線用 `CanvasText` 框線，不再消失（SettingsLayout 手機版的分頁列也是）；基準線一律跨滿容器寬度。SettingsLayout 手機版分頁列和內容的間距改為 `space-4`；切換分類時瀏覽器拒絕改網址（sandbox 的 iframe）也不會出錯。LayerGraph 的「圖／清單」改用 SegmentedControl（同一份內容的兩種顯示方式）。Tabs 的說明：帶筆數的篩選摘要一律用 DataTable 的 `summary`。
- 6914fef: `ui check`：手寫的 `<button>`、`<a href>`、文字 `<input>` 和 `<textarea>` 也算原生控制項（元件的 `ui-*` class 和 Markdown 內容除外）；同一列控制項高度的檢查把 `.ui-field-box` 當成一個控制項；開著的對話框、抽屜和選單的截圖只拍視窗大小。Breadcrumb 的連結加上 `ui-crumb-link` class。
- @seanyeh77/tokens@0.47.0

## 0.46.0

### Minor Changes

- 08bc9ad: 新增 `fonts-latin.css`（Inter、Geist Mono）和 `fonts-tc.css`（Noto Sans TC）：主 CSS 只放前者，中文字型的 CSS 另外非同步載入，不再擋住第一次畫面（做法見 AGENTS.md）。`fonts.css` 不變。
- 0c1f10f: 照一致的命名：NotificationBell 的面板用 `open`、`defaultOpen`、`onOpenChange`，點一則通知是 `onSelect(item)`（之後面板關閉）；`onOpen` 已棄用，仍然可用。SideNav 用 `collapsed` 加 `onCollapsedChange(collapsed)`、`pinned` 加 `onPinnedChange(pinned)`；`onToggle`、`onPin` 已棄用，仍然可用。棄用的名稱在開發時 console 提醒改名。
- 3689fc5: AppShell 沒有 `title`、`tags`、`actions`、`onSearch` 時（詳細頁的標題在 PageHeader）不畫頂部列，內容從最上方開始，不再留一條 64 px 的空白列；平板仍有頂部列放選單按鈕。PageHeader 的 `meta` 可以給陣列，以「 · 」連起來，全形「）」後面不加空格；字串的 `meta` 也照這個規則調整，日期的「）」和時間之間不留空格。
- f781b8e: DetailList 的每一列可以給 `href`（另一個網站加 `external`）：值變成 Link，整列都能點，列高至少 48 px，`ui check` 不再把值裡的連結判為太小的觸控目標。
- 526ae7c: Grid：一欄放好幾張卡片時把它們包在 `Page` 裡，Grid 裡的 Page 卡片間距自動是 24 px（手機 16 px），和欄距相同。新增 `align`（`'stretch'`、`'start'`）：等寬的 Grid 預設一排一樣高，比例 Grid 預設靠上；比例 Grid 裡 `height="fill"` 的圖表要撐滿時給 `align="stretch"`。
- 7ebb98a: 新增 11 個 Phosphor 圖示：`pause`、`play`、`prohibit`、`receipt`、`truck`、`package`、`credit-card`、`shopping-cart`、`storefront`、`map-pin`、`phone`（一般與實心，每個一個模組）。內建圖示共 113 個，`ui docs icons` 列出全部。
- 4f620c6: Workbench 和 ConsoleLayout 的地標完整（axe 的 region、page-has-heading-one 不再失敗）：Workbench 的 `brand` 名稱是 `h1`，主畫面和它上方的列在 `main` 裡（名稱是 `label`），各邊界放在它調整的區塊裡；外框不再是帶名稱的 `group`。ConsoleLayout 的底列也在 `main` 裡，手機上頂列以下整欄都在 `main`。外觀不變。Workbench 用 `storageKey` 記住版面，和其他會記住選擇的元件同名；沒給時只記到重新整理為止。`id` 已棄用，仍然可用（存的資料相同），開發時 console 會提醒改名。
- 0b81a59: Tabs 換成和 SegmentedControl 不同的外觀：文字加 2 px `accent-text` 底線，下緣一條 1 px 基準線，沒有灰底軌道；整排仍高 40 px（手機 48 px）。看得出「換內容」（Tabs）和「換顯示方式」（SegmentedControl）的差別。DataTable 的 `summary` 保留分段控制的樣子。
- f01820e: 數字和單位不再分開換行：`format.fileSize`、`format.compact`（萬、億）、`format.money`（NT$ 後面）改用不換行空格（U+00A0），元件收的字串（說明、提示、EventTimeline 的事件文字、FileUpload 的 `limitText`）也自動把「數字 單位」之間的空格換成不換行空格。比對這些字串的測試要改用 ` `。ZoneMap 數值和單位之間的空格改用單位的字型（Inter），不再是 Geist Mono h2 大小約 20 px 的空隙。SplitPane、Workbench 的邊界和 LayerGraph 的高度把手可以不拖曳調整（WCAG 2.5.7）：點一下依序切換最小、預設、預設的 1.5 倍（LayerGraph：最矮、畫出的高度、最高），念出新的大小，操作方式寫在 `aria-description`。
- 9506ae1: 資料、表單與設定的修正：
  
  - RelativeTime 與 DataTable 的 `format: 'relative'`：伺服器渲染時先輸出完整日期時間，瀏覽器接手後換成依瀏覽器時鐘算的相對時間，不再停在伺服器的字。`format.relative` 把 60 s 以內的未來時間寫成「現在」。
  - KpiCard 新增 `direction`（`'up'` 或 `'down'`，哪個方向比較好），好壞由 `delta` 的正負算出；`good` 改成只用來直接指定。好壞以灰色的「（改善）」「（變差）」寫在比較期間後面，不只靠顏色；`delta={0}` 沒有箭頭。
  - DataTable：沒有 `summary` 的一頁表格顯示「24 筆」，螢幕閱讀器一律念得到筆數；新增 `unit`，頁碼、已選、合計和朗讀都用它；新增 `loading`、`loadingRows`；手機卡片的欄位名稱固定 6 rem、日期和時間各自不斷開；切換摘要時滑出的列不再畫到卡片外；欄位與篩選寫在 render 裡也不會每次重新排序篩選；寫網址改用 `window.history`，沒有時略過。
  - MultiSelect：選單沒開時 Esc 不再清掉已選的值（交給外層的 Drawer 或 Dialog），選 2 個以上時有「清除」，移除會念出；高度 40 px。
  - Select：沒有值又有錯誤時，警告圖示在右端箭頭旁。
  - DatePicker、DateRangePicker：打開時焦點在選中的日期，沒有值時在今天。
  - Checkbox、RadioGroup：點擊範圍和焦點外框只包住框與文字。
  - SettingsLayout：hash 寫成 `#settings-<id>`（仍讀 `#<id>`），hash 路由（`#/…`）時不讀也不寫；手機的分類改用 Tabs。SettingsSection 新增 `actions`。
  - useFormErrors 新增 `isValid(name)`，`onBlur(name)` 回傳欄位是否正確。
  - Toast：觸控螢幕不顯示「Ctrl Z」。

### Patch Changes

- f5a21a0: 文件：guidelines 的按鈕層級和 Toast 時間改成指向元件的用法；CodeView、Markdown 的 README 縮短，外觀細節移到 repo 的 `docs/maintaining/`；data.md、layout.md 指向 DataTable 的 `format: 'money'`、KpiCard 的 `direction` 和 `compareLabel`、SettingsLayout 的 `urlSync`；AGENTS.md 加上 `ui add` 和字型載入的做法。
- 9bbe36a: 文件：Toast 用法寫出觸控螢幕不顯示「Ctrl Z」；AGENTS.md 去掉重複的說明。
- ed5a2ce: Alert 的動作按鈕放在文字那一列的右端，不再多佔一行（約 30 px）；Alert 窄於 480 px 時（手機）放在內文下方。LoginCard 拿掉 1 px 外框，和其他卡片一樣只用陰影。
- 4b9fdd2: AppShell：頁面本身不再捲動。內容捲動區（`.ui-shell-main`）是絕對定位內容的定位框，圖表的隱藏資料表、KpiCard 念出的數值、外部連結的隱藏說明不再把文件撐高（390 px 時文件從 844 px 長到 1734 px，捲下去一片空白）；`.ui-visually-hidden` 加上 `clip-path: inset(50%)`。0.45.1 恢復導覽的平板邊界含 1024 px：600 到 1024 px 用導覽抽屜，大於 1024 px 才有側邊欄（0.45.0 誤改成 1023 px）。
- 22ab76b: 高對比模式（forced-colors）：AccentPicker 的色票保留自己的顏色，各有一圈 CanvasText 外框，選中的那個是 Highlight 外框；目前顏色的預覽方塊也保留顏色。Calendar 選中的日期除了粗體再加 2 px Highlight 外框。
- e598efe: LayerGraph 記住左右捲動位置時用 `storageKey`，沒給時用方框 id 的短雜湊（不再把所有 id 串成一個長字串），最多記 50 張圖，最舊的先忘。Graph 的說明、預覽和 story：圖比外框寬時一開始把選取的方框捲到中間。
- d605d46: EventTimeline：文字換行時種類圖示對齊第一行（和時間同一行），不再垂直置中；執行者名稱換到下一行時從左邊開始，不再多縮排。EmptyState：手機上說明超過一行時靠左排，一行放得下時仍置中。
- 2e98484: AppShell／TopBar 的 `tags` 一律畫成 12 px、`ink-muted`、半粗的小字（有 `tone` 時用 tone 的顏色），不再和標題同字級、同顏色而看起來像標題的一部分；ConsoleLayout 頂列維持和標題相同。Tag 的 README 寫清楚兩者的分別。dashboard 範本加上「示範資料」標記和內容最上方的期間選擇（DateRangePicker，預設最近 30 天）。
- Updated dependencies [08bc9ad]
- Updated dependencies [4b9fdd2]
  - @seanyeh77/tokens@0.46.0

## 0.45.0

### Minor Changes

- 6d721ee: 核心修正：SSR、主題、i18n 與日期。
  
  - SSR 與 hydration：存在 localStorage 的選擇（ThemePicker、AccentPicker、Section 的 `storageKey`、AppShell 側邊欄、`useTour`、DataTable 的 `widthKey`、LayerGraph 的高度與線上文字、Workbench 版面）和媒體查詢在伺服器與瀏覽器第一次渲染都用預設值，接手後才換成存下的值，不再有 hydration 不一致；其他分頁改了也會跟著變。ConsoleLayout 的全螢幕按鈕、KpiCard 與 ProgressRing 的數字動畫也一樣。
  - 主題：`initTheme({ preset: 'teaching' })`（或根元素的 `data-theme-preset`）讓 `setTheme()` 不再蓋掉 teaching preset。沒選過強調色時不再寫 inline 的 `--accent*`，由 `tokens.css` 決定；新增 `resetAccent()`、`pickedAccent()`、`themePreset()`，並匯出 `storedTheme()`、`storedAccent()`。在沒有 `window` 的環境呼叫主題函式不會出錯。遷移：自己用 CSS 覆寫 `--accent` 的頁面改用 `setAccent()`；自己設 `data-theme="teaching"` 的頁面改用 `initTheme({ preset: 'teaching' })`。
  - tokens：每個主題設 `color-scheme`（深色主題的原生捲軸與表單控制項跟著變深）；新匯出 `presets`；`usage` 說明統一成英文並修正 `space-5`、`sidebar-collapsed`。
  - 日期：`format.relative` 跨過午夜以日曆天計算（凌晨 1 點看前一晚 10 點是「昨天」，不是「3 小時前」），7 個日曆天以上寫完整日期。新元件 `RelativeTime` 每分鐘自己更新（全頁共用一個計時器），DataTable 的 `format: 'relative'` 改用它。DataTable 欄位格式改寫成 `format: 'dateTime'`；`'datetime'` 仍可用，開發時警告。
  - i18n：新增 `useLocale()`、`subscribeLocale()`、`<LocaleProvider locale>`（SSR 時一個請求一種語系）；`t()` 支援「情境::原文」的 key。補上缺少的英文翻譯，全形標點改經過翻譯。預設文字不再限定專案：LayerGraph 外部方框的預設標籤從「repo 外」改成「外部」（要原本的字請傳 `externalLabel="repo 外"`），英文的次數從「{n} calls」改成「{n} uses」，DataTable 長文字的「收合」英文仍是 Show less、其他地方的「收合」英文改成 Collapse。CommandPalette 的內建種類改用 `kind: 'page' | 'setting' | 'command' | 'file'`，名稱跟著語系；舊的中文種類名稱仍可用，開發時警告。GraphLegend 不再翻譯頁面自己傳的圖例文字。
  - 開發警告：全部改成英文；`devWarn` 的條件與訊息可以是函式，正式版不再為了警告每次渲染掃過所有列。
  - `consoleZoom` 標成 deprecated（開發時警告），之後的版本會從匯出移除；ConsoleLayout 自己會縮放。
  - `focusMain` 不再在 import 時掛上 document 的事件，改由 AppShell 與 `initTheme()` 啟用。
- a7061b3: 資料與圖表的全面審查修正。
  
  - DataTable：搜尋、篩選、排序與分頁改用 `useMemo`，量欄寬一次只更新一次 state；勾選後的批次操作列移到表格上方（`role="toolbar"`），表頭保留；欄寬邊框的點擊範圍 24 px，點一下邊框依序加寬（不必拖曳）；排序面板每層多「上移」「下移」，方向 radio 改成方向鍵切換；字距或行距改變時重新量欄寬；手機卡片的欄名和值同一行、操作按鈕自己一行；筆數只在搜尋或篩選後顯示；新的 `toolbar={false}` 與欄位 `mono: true`；展開欄有標題；頁碼改成安靜樣式，停用的箭頭維持 4.5:1；列勾選框在深色模式不再是灰底。
  - 表格（DataTable、Markdown）裡有連結的 InlineCode 只顯示連結色的等寬字。
  - BarChart、LineChart：y 軸寬度依刻度文字、刻度改用 1、2、5 的整數步距、新的 `format="compact"`（「50 萬」）、y 軸上方顯示單位；BarChart 新的 `height`（數字或 `'fill'`）；LineChart 的 x 軸標籤不再超出圖；播放頭是 `role="slider"`，看數值時是 `role="application"`，圖後面附只給螢幕閱讀器的資料表。
  - Graph、LayerGraph：變淡時只淡化線與底色，文字改成 `ink-muted`（4.5:1）。LayerGraph 排版與繞線改用 `useMemo`，滑過只切換 class。
  - KpiCard：螢幕閱讀器念得到數值，好壞多念「改善／變差」；「萬」「億」照單位的樣式；變化跟著 `decimals`；內距改成 16 px。
  - Skeleton 看得見（`line` 色）且在減少動態時不動；ProgressBar、Meter 在強制色彩模式下不再消失。
  - TreeList：日期與大小的數字用 Geist Mono；下載鈕改 quiet；「全部展開」改成圖示按鈕；標題 17 px；項目名稱包含畫面上的 meta。
  - ZoneMap：熱度色階預設用資料的最小與最大值；畫面上的數值和單位之間加空格。
  
  升級方式（舊名稱下一版前仍可用，開發時 console 會提示）：
  
  - LayerGraph：`fns` 已移除，改用 `size`。`sizeLabel`、`countLabel`、`externalLabel`、`sharedLabel`、`sharedMeta`、`useLabel`、`inferredLabel`、`inferredText`、`declaredLabel`、`declaredLegend`、`declaredText`、`listLabels` 改成 `labels={{ size, count, external, shared, sharedMeta, use, inferred, inferredText, declared, declaredLegend, declaredText, listNodes, listEdges }}`；`selected`、`onSelect` 改成 `value`、`onChange`；`heightKey`、`scrollKey` 改成一個 `storageKey`。沒有 `storageKey` 時不再寫入 localStorage（原本「線上文字」開關會以方框 id 為鍵名寫入）。
  - TreeList：`selectedId`、`onSelect(node)` 改成 `value`、`onChange(id, node)`；`selected`、`onSelectChange` 改成 `values`、`onValuesChange`。
  - ZoneMap：`selectedId`、`onSelect(zone)` 改成 `value`、`onChange(id, zone)`。沒給 `min`、`max` 時色階改用資料的範圍；溫度圖要維持原本的 20 到 30 請自己傳 `min={20} max={30}`。
  - DataTable：沒有篩選時不再顯示「n / n 筆」；勾選時表頭不再換成批次列，若有測試找 `.ui-dt-head.ui-dt-bulk`，改找 `role="toolbar"`。
- 92da534: DataTable 用 `storageKey` 記住讀者拖出的欄寬和顯示的欄位，和其他會記住選擇的元件同名；`widthKey` 已棄用，仍然可用（存的資料不變），開發時 console 會警告改名。
- 4a6088e: 回饋與按鈕：
  
  - 新增 `toast(message, { tone, action, id })`、`<Toaster />` 與 `useToast()`（Base UI Toast）：右下角（手機在底部分頁列上方）疊放，一直存在的 live region 念出新訊息。一般訊息 3 s 後消失；有動作的（例如「復原」）停留 10 s，滑鼠或焦點在訊息上時暫停，`undo: true` 時按 Ctrl Z（⌘Z）也能復原。`<Toast>` 仍可單獨畫出卡片，新增 `tone`。改法：頁面裡自己管 toast 文字和 `setTimeout` 的，改成在 app 放一個 `<Toaster />`，需要時呼叫 `toast('已儲存')`。
  - `Button` 的 `loading` 改用 `aria-disabled` 加 `aria-busy`，不再設 `disabled`：焦點留在按鈕上，載入中按了不執行也不送出表單。檢查 `button.disabled` 的測試改看 `aria-disabled`。
  - `Button` 與 `IconButton` 在有焦點時被停用，焦點移到同一組裡前一個控制項，不會掉到 `<body>`（例如 TimeControl 的「回到現在」）。
  - 停用的 primary 按鈕保留淡淡的 `accent-soft` 底色。
  - `ErrorPage` 的大號錯誤碼改用 Inter 的等寬數字（tabular-nums）。
- 183e1ff: 字型檔只放在 `@seanyeh77/tokens`：`@seanyeh77/ui` 改成依賴它（安裝時自動一起裝），`@seanyeh77/ui/fonts.css` 改成 `@import '@seanyeh77/tokens/fonts.css'`，由 bundler 解析（Vite、webpack、Next.js 都可以），套件從約 12 MB 降到約 1 MB；`dist/bundle.js.map` 不再放進套件。升級方式：用 bundler 的專案不必改；在瀏覽器直接載入 `node_modules/@seanyeh77/ui/dist/fonts.css` 或從 CDN 載入 `@seanyeh77/ui/dist/fonts.css` 的頁面，改載入 `@seanyeh77/tokens/fonts.css`，或用文件網站固定版本的 `/dist/<版本>/fonts.css`。
- 4a6088e: 表單欄位的 API 統一（破壞性變更，改法如下）：
  
  - `TextField` 的 `onChange` 改成 `onChange(value, event)`，第一個參數是新的文字。改法：`onChange={(e) => setName(e.target.value)}` 改成 `onChange={setName}`；需要事件時用第二個參數 `onChange={(v, e) => …}`。`TextArea` 也多了第二個參數 `event`。
  - 新的共用型別 `FieldProps`：`label`（必填）、`hideLabel`、`hint`、`error`、`required`、`disabled`、`name`。`TextField`、`TextArea`、`Select`、`MultiSelect`、`DatePicker`、`DateRangePicker` 都用它，所以這些元件的 `label` 變成必填。改法：沒有標籤的欄位加上 `label="…"`，看不到標籤時加 `hideLabel`；`Select` 原本只給 `aria-label` 的改成 `label="…" hideLabel`（`aria-label` 仍可用一個版本，開發模式提醒）。
  - `DateRangePicker` 的 `value` 與 `onChange` 改成 `[Date | null, Date | null]`，「清除」會送出 `[null, null]`；型別 `DateRange` 也是這個。改法：`onChange` 的處理函式接受 `null`。新增 `hint`、`error`、`required`、`disabled`、`name`；日曆圖示移到右邊，按鈕名稱包含畫面上的日期文字（WCAG 2.5.3）。
  - `DatePicker` 新增 `disabled`、`name`、`hideLabel`；在 `FormGrid` 裡寬度填滿欄位。`MultiSelect` 新增 `hint`、`required`、`disabled`、`name`，「+n」念成「另外 n 個：…」。`TextArea` 的字數連到 `aria-describedby`，打到上限時念「已達 n 字上限」。`TextField` 保留你自己給的 `aria-describedby` 與 `aria-invalid`。
  - `Checkbox`、`Switch`、`RadioGroup` 可以不受控：`defaultChecked`、`defaultValue`；`onChange` 多了第二個參數 `event`；新增 `name`。`Checkbox` 與 `RadioGroup` 一定要有 `label` 或 `aria-label`（型別檢查）。改法：沒有文字的 `<Checkbox />` 加 `aria-label`。
  - `SegmentedControl` 改用 `options: { value, label, icon }[]`，和 Select、RadioGroup 相同；`items: { id, … }[]` 仍可用一個版本，開發模式提醒。高度改成 40 px（Workbench 的 `mainBar` 裡維持 28 px），觸控裝置 48 px；只有圖示時選中的圖示用 `ink` 色。
  - `Calendar` 的 `focus` 改名 `month`（值改變時月曆跟著換頁）與 `defaultMonth`，新增 `onMonthChange`；`focus` 仍可用一個版本。
  - `AccentPicker` 與 `ThemePicker` 有看得見的標籤（「強調色」「主題」）；色碼欄位改成離開欄位或按 Enter 時才檢查，錯誤與提示連到 `aria-describedby`。
  - `FormGrid` 改用 container query：FormGrid 自己寬 640 px 以上才雙欄，放在 400 px 的 Drawer 裡維持單欄。FormGrid 裡多了一層 `.ui-formgrid-in`，自己的 CSS 選 `.ui-formgrid > *` 的要改成 `.ui-formgrid-in > *`。
  - 新增 `useFormErrors(values, validate)`：離開欄位與送出時才顯示錯誤，送出時焦點移到第一個有錯的欄位。
  - `LoginCard`：外層改成 `<main>`，底色 `bg`、最小高度 100dvh；送出有錯時焦點移到第一個有錯的欄位，錯誤不再同時用兩個 `role="alert"`；「顯示密碼」名稱固定，只改 `aria-pressed`；新增 `logo`。
  - 選項的文字一律 15 px（`text-control`），Switch 旁 `<label>` 裡的文字也是。
  - `Term variant="inline"`：鍵盤 focus 不再自動打開說明，按 Enter 或點一下才打開；要舊的行為時加 `openOnFocus`。
  - Checkbox 與 Switch 在強制色彩模式（Windows 高對比）下用系統色，勾、橫線與圓鈕不再消失。
- d3a0f11: 全面審查修正的整合：
  
  - AppShell 自動放一個 Toaster：AppShell 裡的頁面直接呼叫 `toast()`；頁面自己放了 `<Toaster />` 時改用頁面的。Toaster 還沒出現前呼叫的 `toast()` 會排隊，不再遺失。
  - SettingsLayout 的 `toast` prop 改成 deprecated（開發時警告，仍可用）：改在儲存時呼叫 `toast('已儲存', { id: 'saved' })`。舊 prop 也經由 `toast()` 顯示，不再蓋住手機的分頁列。
  - FileUpload 的 `status: 'error'` 改名為 `'danger'`；舊值仍可用，開發時警告。
  - LoginCard 的「忘記密碼」改用 Link。觸控螢幕上清單選項與 DataTable 篩選的數字欄位至少 48 px；MultiSelect 打開清單時輸入框仍有名稱；DataTable 沒有資料時的 ARIA 表格結構完整；LineChart 資料表的「名稱（單位）」欄名有英文。
  - 新字串的英文：DataTable 排序順序與欄寬調整、KpiCard 的「改善／變差」、圖表資料表的欄名。
  - `ui check` 在頁面自己也跑 axe（Storybook 的無障礙 addon）時等它跑完，不再失敗。
- 693c84a: 版面、狀態與範本的全面修正。
  
  - 新增 `Link`：文字連結，`accent-text` 色加底線，`external` 另開分頁並加圖示，`render` 給路由器的連結；沒有 class 的 `<a>`（Markdown、舊內容）也套用連結色，不再是瀏覽器預設的藍色。
  - 新增 `PageHeader`：詳細頁的頁首（標題、狀態與一行資訊、一個主要按鈕、外框按鈕、「⋯」選單；手機上外框按鈕收進「⋯」）。標題只出現一次：詳細頁的標題給 PageHeader，AppShell 不給 `title`。
  - 新增 `SettingsRow`：設定的一列（名稱、說明、右邊的 Switch），整列是 `<label>`。Switch 新增 `aria-describedby`。
  - `Grid` 的 `columns` 可以給比例，例如 `[2, 1]`（主要內容加側欄），960 px 以下一欄。
  - `Badge`：一律是狀態圓圈加文字，沒有底色和陰影；新增 `tone`（`neutral`、`info`、`success`、`warning`、`danger`）和 `closed`、`online`、`offline` 預設（型別 `BadgePreset`，`BadgeStatus` 仍是原本 5 種）；`fail` 的圓圈改成空心加 ×；只有 `warning`、`danger` 的文字上色加粗，`doing` 改成一般粗細。遷移：`variant` 已停用，直接拿掉；放在頁面上（不在 Card、DataTable 裡）的 Badge 不再是浮起的 Chip。
  - `Tag`：`variant="forecast"` 換成 `icon="trend-up" tone="info"`，`variant="demo"` 換成 `icon="info"`；舊寫法這一版仍可用，開發模式會提醒。
  - `AppShell`、`TopBar`：新增 `tags`（標題旁，例如「示範資料」）；`breadcrumb` 停用（麵包屑放在內容最上方的 `<Breadcrumb>`）；`<main>` 加上 `id="main"`；頂部列標題至少保留完整寬度或 45 %，專案切換器先縮。
  - `ProjectSwitcher`：狀態改用 Badge 的圓圈；放不下時狀態文字整段拿掉，名稱只用一個「…」截斷。
  - `Card`：標題至少保留 8 個字，放不下時 `actions` 換到標題下一列靠右。
  - `Alert`：拿掉上緣色條；動作按鈕 40 px，移到內文下方（有沒有「✕」都對齊）；「✕」40 px。
  - `EventTimeline`：`kind` 可以是任何字串，新增 `kinds`（圖示、名稱、tone）與 `actor`；跨好幾天時每天上方有日期。
  - `SettingsLayout`：選中的分類寫進網址 hash（`urlSync`，給了 `value` 時不寫），換分類時念出名稱；手機上卡片撐滿寬度；內容最寬 760 px，卡片間距 32 px；在 AppShell 裡標題重複時提醒。`SettingsSection` 與 `DangerZone` 標題 17 px；`DangerZone` 改成卡片陰影、只有標題是紅色。
  - `SideNav`：底部的圖釘和收合圖示 22 px，和項目圖示對齊。`NotificationBell` 的名稱改成「通知中心」。
  - `CodeView`：沒有 `file` 或 `title` 時是以語言命名的 group（不是 landmark）；註解不再用斜體。
  - 強制色彩模式（Windows 高對比）：焦點、選取指示、勾選與開關、狀態圓點和卡片邊緣都看得到。
- 4a6088e: 浮層的開關與確認：
  
  - `Dialog`、`Drawer`、`Popover`、`Menu`、`CommandPalette`、`Tour` 都接受 `open`、`defaultOpen` 與 `onOpenChange(open, reason)`。`Dialog`、`Drawer`、`Tour` 的 `onClose` 仍可用一個版本，開發模式提醒。改法：`onClose={() => setOpen(false)}` 改成 `onOpenChange={setOpen}`；Tour 用 `useTour` 的 `tour.onOpenChange`，`reason` 是 `'done'` 或 `'skip'`。
  - `Dialog` 的 props 改成聯集型別：`confirmLabel` 加 `onConfirm` 與 `actions` 只能擇一，`modal={false}` 的靜態面板不能同時給 `open`；寫錯組合時型別檢查不會過。`tone` 的 `'default'` 改名 `'neutral'`（舊名仍可用）。內文用 `aria-describedby` 連到框；`tone="danger"` 是 `role="alertdialog"`，焦點先到「取消」。測試裡找危險確認框的 `getByRole('dialog')` 要改成 `getByRole('alertdialog')`。
  - `Drawer` 有未儲存的修改時，「放棄未儲存的變更？」出現在抽屜自己的底部，不再是蓋在頁面中間的對話框（測試裡改找 `getByRole('group', { name: '放棄未儲存的變更？' })`）。新增 `description`。
  - `Popover` 的 `count` 只收數字（`count="2"` 改成 `count={2}`），新增 `unit`、`className`。
  - Menu、Select、MultiSelect 與 DataTable 篩選面板的選項一律 40 px 高、文字 15 px。Tabs 整排高度改成 40 px。
  - 新的型別 `OpenChangeReason`、`OpenStateProps`。

### Patch Changes

- 48b2b67: LineChart 與 BarChart 的 y 軸寬度一律用最後一次量到的標籤寬度：字型載入前後量到的值不同時，不再保留較早的值，同一頁每次畫出的圖都一樣。
- 44764bc: DataTable 換頁或篩選時淡出的舊列複本設為 `inert`，裡面的連結與按鈕不能取得焦點，也不重複表格裡的 id，動畫期間不再違反 axe 的 aria-hidden-focus 規則。
- fdfaeb2: 文件整理：
  
  - AppShell 的導覽抽屜在 600 到 1023 px，1024 px 以上有側邊欄（剛好 1024 px 寬的視窗現在有側邊欄）；文件和 `bp-desktop` 的說明寫清楚 1024 px 只是導覽的邊界，頁面排版的斷點仍是 600、960、1280 px。
  - 套件的 `docs/` 多了 `agents.md`（做頁面的閱讀路徑）和 `icons.md`；`ui docs icons` 印出所有內建圖示名稱，`ui docs agents` 印出閱讀路徑。
  - guidelines 補上常見頁面（清單、詳細、Dashboard、設定、表單）與狀態回饋（載入、失敗、空清單、Toast）的規則；每條規則只說一次。DataTable、LayerGraph、TreeList、Workbench、CodeView、Markdown 的 README 縮短，實作規格移到 repo 的 `docs/maintaining/`。
  - 元件分組重新整理（`ui list`、llms.txt）：新增「版面與外框」「監控畫面」「程式碼與架構圖」「文字標記」，「頁面範本」改名「整頁元件」。`useFormErrors` 不再被 `ui docs` 當成指南。
  - 每個匯出元件的 prop 都有一行 JSDoc（編輯器和 props 表格看得到）。
  - tokens.json 的 `dur-toggle`、`dur-nav`、`space-5` 說明照實際用途改寫。
- 523b0d5: 觸控裝置上 Workbench 的 `mainBar` 裡的 SegmentedControl 維持 28 px 高（每個選項的觸控範圍仍是 48 px），不再超出 36 px 的列。Badge 與 Toast 的預覽拿掉多出來的內距，和下方內容對齊。
- 85e523d: `ui check` 多檢查：被截斷又沒有 Tooltip 或 title 的介面文字、跑出卡片外的文字、1280 px 時小於 24 px 又擠著別的目標的目標（WCAG 2.5.8）、axe-core 的 WCAG 2.0、2.1、2.2 A 與 AA 規則（`--no-axe` 關掉），並自動點開分頁、SettingsLayout 分類和工具列選單檢查打開後的畫面（`--no-interact` 關掉；`--open <selector>` 加上自己的狀態）。頁面沒有 viewport meta 時只回報一次「缺 viewport meta」，不再把觸控目標算在元件頭上；整列可點的列連結（DataTable 的 `a.ui-dt-rowlink`）不算小目標。`ui check` 用和 `ui shots` 相同的 Chromium。`ui shots` 的整頁截圖包含 AppShell 主內容裡捲動的部分；網址的截圖檔名改用路徑加 hash，不含冒號，同一個網站的頁面不再互相覆蓋。`--help` 印出各指令的說明。`ui docs` 不加名稱時先印閱讀順序，`ui list` 依分組列出元件（`@seanyeh77/ui` 的 `docs/components.json` 提供分組）。升級方式：用網址產生的基準圖要重新產生（檔名改了）；新的檢查找出的問題要修，或暫時加 `--no-axe`、`--no-interact`。
- Updated dependencies [6d721ee]
- Updated dependencies [fdfaeb2]
- Updated dependencies [183e1ff]
  - @seanyeh77/tokens@0.45.0

## 0.44.0

### Minor Changes

- 1e25908: 清單頁的外觀整理：DataTable 新增 `action`，頁面的主要操作（「新增」）放在摘要那一列的右端（沒有摘要時在工具列右端），不再單獨占一列；Card 只有按鈕沒有標題、包著表格時開發模式會提醒改用 `action`。`rowActions` 不再占一欄：滑過或鍵盤移到列上時疊在列的右端，底色跟著列（新的 CSS 變數 `--dt-row-bg`），觸控螢幕一直顯示並在列尾留 `actionsWidth` 的空位，列裡的 IconButton 一律是安靜樣式。展開箭頭欄只在這一頁有 `long` 格子被截掉（或有 `fullText`）時出現；勾選欄改成 40 px、沒有邊框，表頭的全選框一直顯示。摘要分段上的筆數只寫數字（單位仍給螢幕閱讀器，Tabs 新增 `hideUnit`），Tabs 的筆數改用一般字體的等寬數字、次要文字色。空的格子寫灰色的「—」。`format.dateTime` 在「）」後面不再加空格（`2026/11/04（三）13:00`）。放在 `padding={false}` Card 裡、沒有頁碼的表格，最後一列直接到卡片底邊。手機上搜尋框、篩選、筆數和排序同一列，Card 裡的卡片清單不再有第二層陰影。
- e4cc89a: DataTable 的工具列變成一個完整的結構：摘要分段、搜尋框、「篩選」「排序」「⋯」和 `action`（「新增」）放得下時同一列（摘要靠左，可伸縮的搜尋框和按鈕靠右，全部 40 px），放不下時摘要自己一列；有摘要且沒有搜尋或篩選時不再重複顯示「4 / 4 筆」。欄寬重新分配：只貼合內容的文字欄最窄 128 px，主要欄和 `long` 欄各一份剩下的寬度，放得下時先各拿到一行的寬度（`long` 最多 512 px），不再讓長文字吃掉整張表。列操作不再蓋住最後一欄：最後一格右邊留好按鈕的寬度（量出來的，`actionsWidth` 可指定），日期和數字永遠完整。`ui check` 量工具列高度時把分段控制當成一個控制項。

### Patch Changes

- d988360: 修正 codemap 升級後回報的三個問題：
  
  - Workbench：手機上下方面板的拖曳把手在觸控螢幕上有 48 px 高的觸控範圍（看得到的部分仍是 20 px，往上延伸一塊透明範圍，不蓋住下面的分頁列），`ui check` 不再回報 `Panel height 390 x 20 px`。
  - ProjectSwitcher：「專案 · 狀態」的「·」前面少了空格（顯示成「audio-demo· 即時」），現在兩邊各一個空格。
  - 收字串的說明 prop 把反引號裡的文字顯示成行內程式碼（InlineCode），不顯示反引號；只有一個反引號時照原樣顯示。適用：EmptyState 的 `description`、`steps`，SettingsSection 的 `description`，TextField、TextArea、DatePicker 的 `hint`、`error`，Select、MultiSelect、LoginCard、FileUpload 檔案的 `error`，Alert、Toast、Dialog 字串內容，Drawer 的 `confirmText`，DangerZone、ErrorPage 的 `description`，EventTimeline 事件的 `text`，KpiCard 的 `target`、`verdict.text`，NotificationBell 通知的 `body`（Term 的 `text` 原本就支援）。CodeText 和 LayerGraph 標籤改用同一個解析函式；CodeText 開頭單獨一個反引號時不再被當成程式碼。
- 8bf7f6e: Markdown：清單項目只有一個連結時（例如參考資料清單），連結撐滿整列，整列都能點，滑過有 `surface-sub` 底色；觸控螢幕上至少 48 px，滑鼠操作時 32 px。`ui check`：Markdown 內容裡的標題（`.ui-md-h`）可以換行，介面標題仍不能換行；程式碼區塊、表格框這類只為了用鍵盤捲動才能聚焦的內容不算觸控目標。

## 0.43.1

### Patch Changes

- 1e39a0b: 在 jsdom 測試裡不必再自己補 API：DataTable 量欄寬時用到 jsdom 沒有的 `Range#getBoundingClientRect` 與 `ResizeObserver` 而當掉的問題已修正，Tabs、SegmentedControl、SplitPane、Markdown 表格、LayerGraph、Tour、Workbench 與表格的捲動漸層在沒有 `ResizeObserver` 時也不再當掉。LayerGraph 在沒有 canvas 時改用估計的文字寬度（不再印出 jsdom 的「Not implemented」錯誤），Section 與 LayerGraph 在沒有 `scrollIntoView` 時略過捲動，拖曳把手在沒有 pointer capture 時照常運作。量不到版面時元件維持預設欄寬與大小，瀏覽器裡的行為不變。每個 story 現在都在 jsdom 與 `renderToString` 下測試渲染與常用操作。

## 0.43.0

### Minor Changes

- f3673a3: 圖示改為按需載入：每個圖示是一個獨立模組，有 build 的專案只打包頁面用到的圖示（只用 Button 時 JS 從 357 KB 降到 303 KB），`<Icon name>`、`icon` 屬性、`IconName`、`icons` 與 `bundle.js` 的用法都不變。元件固定顯示的圖示隨元件打包、立即顯示；其他名稱第一次顯示時載入，載入前是同樣大小的空白方框。新增選用的 `preloadIcons()`，讓首屏圖示在第一次畫面就出現；`name` 不是內建名稱時有開發警告。

## 0.42.0

### Minor Changes

- ade4d1d: 樣式改放在 cascade layer `ui` 裡（`tokens.css` 在 `ui.tokens`，`styles.css` 在 `ui.components`）：頁面不加 layer 的 CSS 一定蓋過元件與 token，不必比 specificity 或加 `!important`。兩個檔案開頭宣告 `@layer theme, base, ui, components, utilities;`，配合 Tailwind v4 時 utility class 可蓋過元件、preflight 不會蓋掉元件（在主要 CSS 檔最前面寫同一行即可不受載入順序影響）。原本靠 layer 放自己規則的頁面：排在 `ui` 之前的 layer 現在會輸給元件。元件 CSS 的 `!important` 宣告比頁面沒有 layer 的 `!important` 優先。
  
  ES module 改為一個原始模組一個檔案，bundler 只留下頁面 import 的元件；`'use client'` 在每個元件模組開頭，`@seanyeh77/ui/format` 仍不含 `'use client'`。新增 `@seanyeh77/ui/css/<Name>.css` 分檔：先載入 `css/base.css`、再載入用到的元件、最後 `css/end.css`，只用 Button 時 CSS 從約 148 KB（gzip 25 KB）降到約 14 KB（gzip 3.6 KB）。`styles.css` 仍是預設載法，畫面不變（75 個預覽頁在 390 px、1280 px 亮暗共 300 張截圖與改動前相符）。

### Patch Changes

- fb81a5d: 分檔 CSS 修正：每個 `css/<Name>.css` 都帶齊它需要的其他元件的檔（DatePicker 帶 Calendar、IconButton 帶 Tooltip、Button 帶 Dialog 等），需要的檔排在後面時 build 直接失敗；`LineChart`、`TextField` 等沒有自己樣式的元件也有 `css/<Name>.css`。`styles.css` 的規則順序跟著調整，畫面不變。`backdrop-filter` 與 `user-select` 的 `-webkit-` 寫法移到標準屬性之前，bundler 壓縮後不再丟掉背景模糊。`ui check` 新增一項：列出頁面沒放進 cascade layer、用元素或 `*` 選擇器、又蓋過元件宣告的 CSS（重設 CSS、範本附的 `index.css`）。每個套件加上 README。
- ac4911e: Tabs：放得下的分頁列不再偶爾在右側出現捲動漸層（漸層改依最後一個分頁的位置判斷，不受移動中的選取框影響）。

## 0.41.0

### Minor Changes

- be1018c: DataTable：合計列一起量欄寬，「平均 63 %」不再被切掉；`width` 對每一種欄位都只是最小寬度，不再讓欄位變短（欄位短不短只看數字、單位、格式與狀態）；量欄寬改成每個畫面最多一次，只在列或欄位改變時進行。「/」只交給看得到的表格，焦點在清單、格線、選單、對話框時不接，搜尋框拿到焦點後才攔下按鍵。`rowHref` 的列：中鍵與 Ctrl、⌘、Shift＋點擊在新分頁開啟，選取文字時不開啟；新增 `onRowOpen(row, event)` 給 SPA 推路由。Shift＋點勾選框的起點在搜尋、篩選、排序或每頁筆數改變後重新開始。單位、相對時間、「合計」「平均」改用一般字體，只有數字用 Geist Mono（Markdown 表格的數字欄也一樣）。`padding={false}` 的 Card 裡，摘要分段控制和卡片邊緣隔 16 px；手機上捲動時停在完整的項目上。Card：沒有 `title` 時 `actions` 一樣靠右，不再有空的占位元素。TextField：錯誤訊息只在有錯誤時插入，新的錯誤念一次。
- bc1608a: DataTable 只給欄位就有合適的預設：
  
  - 欄寬：第一個文字欄和 `long` 欄占剩下的寬度，數字、單位、日期、長度、狀態、其他短文字和有 `width` 的欄貼合內容（量標題和格子）。`grow` 仍然優先。
  - 工具列：搜尋框（320 px，最窄 240 px，放大鏡 20 px）、「篩選」、「排序」和新的「⋯」（更多表格操作）都是 40 px 高；「欄位」（加「還原預設」）、「複製成 Markdown」、「放大表格」移進「⋯」，複製後在按鈕下方顯示「已複製」。
  - 按「/」移到第一個表格的搜尋框（`searchShortcut`，預設開），空白時框內顯示「/」。
  - 有篩選條件時「篩選」按鈕變強調色，工具列下方列出可移除的條件標籤和「清除全部」。
  - 新欄位設定：`secondary`（格子下的第二行）、`format: 'duration'`（46:42、1:54:49）；新的 `rowHref`（第一欄變連結、點整列開啟）。
  - 日期欄是 `<time>`，依時間排序；相對時間滑過時顯示完整日期。
  - 列的狀態：滑過是中性淡底，勾選是 `accent-soft` 加左緣 3 px 線，鍵盤所在列是左緣 2 px 線；表頭下緣改用 `line-strong`；深色主題的斑馬紋較淡。
  - `stickyFirst` 時勾選欄和展開箭頭欄也固定；`widthKey` 也記住顯示的欄位；Shift＋點勾選框選取一段。
  - 開發時警告：`summary` 和篩選或檢視篩同一欄、有單位的欄位收到含單位的字串。
  - 排序箭頭用 `ink-muted`；檢視分頁、取消選取、「顯示全部」加上焦點外光暈；移除手機卡片裡 Badge 的覆寫樣式（Badge 自己處理）。
  - 新增 `format.duration(seconds)`。
- 20b6f04: 焦點、填色與狀態記號一律達到 WCAG 對比：文字 4.5:1，非文字 3:1，淺色、深色、教材主題與 8 個推薦色票都成立。
  
  - 焦點：所有控制項改用同一種焦點樣式，2 px 實線外框、離控制項 2 px（貼齊會裁切的容器時畫在內側 2 px），顏色是新的 `focus` token（等於 `accent-text`，在每種底色上至少 4.5:1）。原本 3 px 的 `focus-ring` 光暈只有約 1.6:1（淺色）與 2:1（深色），已全部換掉；`styles.css` 也對其他 `:focus-visible` 元素預設同一種外框。`focus-ring` 保留為舊名稱，數值和 `focus` 相同；`danger-ring` 不再使用，數值改為 `danger-text`。
  - 強調色填色：`setAccent()` 換算出的 `accent` 在 `bg`、`surface`、`surface-sub`、`surface-chrome`、`accent-soft` 上至少 3:1，`on-accent` 在它上面至少 4.5:1；不夠時淺色混黑色（每步 4%）、深色混白色（每步 5%）。深色主題預設 `accent` 由 `#2457d6`（在 `surface-sub` 上 1.69:1）改為 `#6689e2`（3.09:1），`accent-hover`／`accent-press` 改為往亮的方向 `#7897e5`／`#88a3e8`，`on-accent` 改為 `#171512`。淺色的 8 個推薦色不變。
  - 語意實色：淺色 `success` `#1ca655` → `#1b9f52`、`warning` `#d68710` → `#bc770e`，深色 `danger` `#cd2823` → `#dc6965`，在各底色與表格列上至少 3:1；新增 `on-danger`（淺色白、深色 `#171512`）給危險按鈕與數字徽章的文字。必填星號改用 `danger-text`。
  - 狀態記號：Badge 的進度圓圈、TreeList 與 Workbench 的圓點、ProjectSwitcher 的狀態點、Meter 的標記與圓點、LineChart 的門檻線改用 `success-text`、`warning-text`、`danger-text`、`accent-text`，草稿用 `ink-muted`。
  - Tabs 與 SegmentedControl 選中的白塊加 1 px `line-strong` 框，選中處對灰底達到 3:1。
- dbee37f: 放在 `Card` 或 `DataTable` 裡的 Badge 不論寬度都自動變成圓點加文字、沒有陰影，圓點樣式只有失敗、審核中、進行中用狀態色，完成與草稿用 `ink-muted`；Button 新增 `variant="quiet"`（無外框、`ink-muted` 文字、滑過 `surface-sub` 底色）；新增 `radius-xs` 4 px 給行內程式碼、Term、按鍵與 SegmentedControl，Tabs 指示塊與分頁改用 `radius-sm`，所有膠囊圓角改用 `radius-full`；深色 `shadow-chip` 變淡、`surface-chrome` 調亮為 `#3d3834`、`accent-soft` 改為 `surface` 混入 22% 強調色（`#343c55`，`setAccent` 同步），`line-strong` 深色調亮為 `#988c80`，兩個主題在 `surface` 與 `surface-sub` 上都達 3:1；8 個推薦強調色在淺色主題本身就達 4.5:1，未達標的 6 個改深（紫 `#864ad1`、桃紅 `#ba3873`、紅 `#c53228`、橘 `#ab5101`、綠 `#077b42`、青 `#027874`），教材主題的強調色隨之改為 `#027874`；SearchField 清除鈕、`ui-link-btn`、SideNav 的圖釘與收合按鈕有 Focus 外光暈，圖釘與收合按鈕改用右側 Tooltip；Tooltip 新增 `side="right"`；TextField 的錯誤訊息改為 `role="alert"`，LoginCard 的帳號錯誤因此和密碼錯誤一樣會被念出，「忘記密碼？」改為「忘記密碼」；Grid 的說明改為實際的欄數變化。
- f7ac5f6: 新增字級（`--text-*`，12 px 到 49 px，Tailwind 的 `text-*` 帶行高）、動畫時間（`--dur-*`）、動畫曲線（`--ease-*`）和層級（`--z-*`）token，`styles.css` 的字級、動畫時間、曲線和 z-index 全部改用這些 token，數值不變；最小字級是 12 px，原本 9 px 和 11 px 的手機分頁列文字、通知數字、排序順序、副檔名標籤和層級數字改成 12 px。文字對比在 `surface-sub`、`surface-chrome` 和 `accent-soft` 上也達 4.5:1：深色 `accent-text`、`danger-text`、`info-text` 稍微調亮，淺色 `warning-text` 稍微調暗，`setAccent` 換算自訂強調色的文字色時也檢查這些底色。`pnpm test` 會檢查 `styles.css` 沒有寫死已有 token 的字級、時間和層級。

### Patch Changes

- 75bbec2: `ui check` 新增兩項檢查：同一列工具列裡的控制項高度相差超過 1 px（例如「篩選」40 px、「欄位」32 px），以及表格列或卡片裡帶陰影的狀態標籤（`.ui-badge`）；兩項都寫出原因與修正方式。`docs/guidelines.md` 新增清單頁的做法（清單放在一張 Card，主要操作「新增」放在 Card 的 `actions`，筆數由表格工具列顯示）、按鈕層級（primary、secondary、quiet、danger）、表格與卡片裡的狀態圓點，以及時間長度格式（`46:42`、`1:54:49`）。`docs/data.md` 新增表格頁的規則：摘要已有筆數時不再用 KPI 卡片重複、要處理的狀態緊接在「全部」後面、摘要的欄位不再放進篩選、數字欄用 `numeric` 加 `unit`、失敗的列寫出原因並提供「重試」、執行中的進度寫在次要文字、列操作超過 2 個收進「⋯」、用 `rowHref` 打開一筆資料。`docs/motion.md` 的主題切換時間改為實際使用的 300 ms。
- b42450a: 文件改成依需要讀取：`docs/guidelines.md` 只留每一頁都需要的核心規則，其他規則分到主題檔（`layout`、`forms`、`data`、`monitoring`、`code`、`theme`、`motion`）和各元件的 README，套件的 `docs/` 一併附上這些主題檔。每個元件的 README 開頭新增「用法」：一句話說明、最短的範例與最常用錯的規則。`ui docs <Name>` 預設只印「用法」，加 `--full` 印整份 README；`ui docs` 也能印主題檔，`ui list` 列出主題檔與元件的一句話說明。
- 0daa633: EmptyState 目前的步驟加上 `aria-current="step"`，不只靠顏色標示。
- 0daa633: `format.fileSize` 四捨五入後滿 1,024 KB 或 1,024.0 MB 時改寫成 1.0 MB 或 1.0 GB，`format.compact` 四捨五入成 10,000 萬時改寫成 1 億，英文介面的台幣金額寫成 `NT$486,000` 而不是 `$486,000`。
- 6217554: KpiCard 縮寫數字裡的「萬」「億」改用一般字型，Geist Mono 只用在數字上。
- 0daa633: ThemePicker 與 AccentPicker 的色票改成只有一個 Tab 停留點，方向鍵移到下一個選項並套用，與 RadioGroup、SegmentedControl 一致。
- 4a10b3c: 對比、焦點、字型與錯誤欄位的修正：
  
  - 淺色 `warning-text` 由 `#955e0b` 調成 `#945d0b`：在紅色色票（`#c53228`）算出的 `accent-soft` 上由 4.49:1 提高到 4.55:1。對比測試改為檢查所有文字 token 在每個推薦色票算出的 `accent-soft` 上達 4.5:1。
  - DataTable 格子裡的可聚焦元素改畫內側焦點外框；截斷的長文字裡的連結取得焦點時整段展開。CommandPalette 搜尋列有焦點時畫內側外框。SettingsLayout 分類與 LayerGraph 方框的焦點外框不再被捲動區切掉。
  - 中文不再用 Geist Mono：KpiCard 單位、TreeList 日期與 meta、ProgressBar 的「完成 ✓」改用一般字體（數字等寬）。LayerGraph 節點新增 `code`，名稱是路徑或模組時才用 Geist Mono，預設一般字體。
  - 表格列裡完成的 ProgressBar 改用 `success-text`，選中的列上也有 3:1。
  - 所有欄位的錯誤樣式一致：紅框、框內警告圖示、下方錯誤訊息。TextArea、Select、MultiSelect、DatePicker 新增 `error`；LoginCard 密碼欄補上圖示。
  - DataTable 的合計列在手機上不再隱藏，改成卡片下方的摘要。
  - `ui check` 在用 bundle.js 的頁面呼叫 `UI.setTheme()` 切換淺色與深色，深色檢查真的是深色。
  - 文件與範例裡的專案名稱換成通用的例子。
- 0daa633: SearchField 按「清除搜尋」後焦點留在搜尋框，不會因清除鈕消失而跑回頁面開頭。
- 0daa633: TextArea 的 `hint` 以 `aria-describedby` 連到輸入框，螢幕閱讀器會念出說明。

## 0.40.0

### Minor Changes

- 1674a47: ZoneMap 新增 `fill`：列高平分地圖拿到的高度（最少 `rowHeight`），在 ConsoleLayout 的主視覺卡片裡撐滿、不留空白。

## 0.39.0

### Minor Changes

- 93bb051: 新增 ConsoleLayout：全螢幕監控畫面的版面（頂列、主視覺、側欄、底列，整頁不捲動，大螢幕等比放大 1 到 1.5 倍，手機排成一欄）。LineChart 依實際寬度畫，字不再跟著圖變大，新增 `height`，x 軸標籤太擠時自動隔開，`marker` 標籤不超出右緣；Tag `variant="demo"` 改用旁邊文字的顏色；新增 corners-in 圖示。

## 0.38.0

### Minor Changes

- 19a8794: 新增 `ZoneMap`（分區平面圖：依數值填熱度色階，名稱和狀態同一行、31 px 主數值、一行次要資訊；選取外框和告警內框不同樣式，可以用鍵盤選取）、`EventTimeline`（事件由新到舊，時間、類型圖示、說明，附空狀態文字）、`TimeControl`（28 px 時鐘、兩行說明、「回放」／「停止回放」與「回到現在」）。`KpiCard` 新增 `size="compact"`（22 px 數字）、`verdict` 與 `target`：判定只在需要注意時取代目標那一行。`Tag variant="forecast"` 與 `variant="demo"` 改成圖示加文字、沒有底色，字級跟著旁邊的文字。新增圖示 arrows-left-right、sparkle、trend-up。

## 0.37.0

### Minor Changes

- 700b9fe: LineChart 新增監控畫面用的功能：y 軸下限 `min`；每組資料的 `dashed`、`color` 與 `null` 值；兩組之間的差額帶 `band`（依正負填色，或省下的量填 success）；「現在」線與未來區的預測斜線 `now`；注意與上限的虛線 `thresholds`；單點預測 `marker`；可拖曳、可用鍵盤移動的播放頭 `playhead`；圖上方的大字 `headline`；底部的狀態色帶 `status`；沒有資料時的文字。新增 `StatusBand`（沿時間軸的類別色帶，附圖例）與 `Meter`（8 px 閾值條，分段淡底、圓點標目前值，狀態和數值右側對齊）。

## 0.36.0

### Minor Changes

- f00ddb8: 新增資料用的顏色：熱度色階 `heat-1`…`heat-7`（冷藍 → 中性灰 → 橘紅）、差值發散色階 `diverge-neg-strong`…`diverge-pos-strong`（負藍、0 灰、正橘）、第 4 個類別色 `chart-4`（暖灰）與預測紋理的顏色 `forecast-stripe`，淺色深色都有。UI 新增 `textOn(fill)`（在深色與白色中選對比較高的字色）、`heatToken()`、`divergeToken()`，class `ui-forecast` 在填色上疊斜線紋理，`Tag` 新增 `variant="forecast"`（「預測」）與 `variant="demo"`（「示範資料」）。LineChart 最多四組資料。新增文件頁 DataColors，guidelines 補上監控畫面的最小字級、大螢幕縮放與危險動作規則。

## 0.35.0

### Minor Changes

- 67fd71a: CodeView 的 `peek` 也接受一段範圍 `{ from, to }`：範圍內每一行都用 peek 的外觀標示。整段放得進畫面時，以最小的捲動量讓整段都看得見，已經看得見時不捲動；整段比畫面高時，把第一行捲到頂端。捲的是程式碼本身，或包住它、可以捲動的最近一層。和單行一樣不移動焦點、不影響選取。

## 0.34.0

### Minor Changes

- 0b421ff: 新增 `SegmentedControl`：同一份內容的兩三種顯示方式之間切換（例如「預覽／原始碼」），高 28 px，`iconOnly` 只顯示圖示、文字放在提示裡，可以放進 Workbench 的 `mainBar`；Workbench README 寫明 `mainBar` 能放的東西與高度。IconButton 的第一次使用提示泡泡改放在按鈕左邊、同一列，不再蓋住下方的列（左邊放不下時才放在下方）。`AiMark` 改成句尾的灰色小字「AI 撰寫」，新增 `text` 顯示其他來源標示（例如「推測」）；Markdown 的 `[AI](ai:)` 不論寫在開頭或結尾，都畫在那一段的最後，`[推測](ai:)` 顯示「推測」。

## 0.33.0

### Minor Changes

- 78e2f8d: CodeView 新增 `onLine(line, how)`：讀者點一行或用鍵盤移到一行時呼叫，拖曳選取文字不算。新增 `peek` 屬性，從外部暫時標示一行，和 `target` 分開，需要時捲到看得見的位置，不移動焦點也不影響選取。`target` 改變或呼叫 `focusTarget()` 時，若讀者在程式碼裡選取了文字，保留選取，不搶焦點、不捲動。複製多行時只複製程式碼，不含行號與螢幕閱讀器文字。TreeList 再點一次已選取的列時不再展開或收合，也不重跑展開動畫。

## 0.32.0

### Minor Changes

- 28072b2: Term 新增 `variant="inline"`：句子裡的名詞畫灰色虛線，滑鼠停 500 ms 或鍵盤焦點時顯示說明卡，手機點一下從下方打開，螢幕閱讀器念「cookie，有說明」。CodeView 新增 `terms` 與 `termsMark`：只在註解和字串裡以整個字比對，預設每個檔案標第一次，名稱連結優先，← → 也會停在名詞上，Enter 打開說明。Markdown 新增 `terms` 與 `termsMark`（預設每個段落、清單項目或表格格子標第一次），也可以用 `[cookie](term:cookie)` 指定某一處。匯出 `TermDef`、`TermsMark` 型別。

## 0.31.0

### Minor Changes

- 3643238: `Workbench` 的麵包屑移到主畫面上方一條 36 px 的列，右邊用新的 `mainBar` 放頁面按鈕；檔案總管新增 `explorerFilter`，是同高的篩選列，三條橫線對齊。手機上麵包屑顯示完整路徑，不再被頂列按鈕擠到只剩一個字。`CodeView` 新增 `header`：`'float'` 不佔一列、語言和按鈕浮在右上角，`false` 完全不畫，兩者都照 `file` 判斷語言。按鍵說明平常不顯示，點鍵盤按鈕或在程式碼裡按 ? 才彈出。

## 0.30.1

### Patch Changes

- cd20daf: 修正 `Workbench`：在手機或窄螢幕上掛載時立刻呼叫 `show()`，打開的面板會在第一次量到寬度後被收掉。現在第一次量寬度不算「換寬度」，`show()` 也改用呼叫當下的實際寬度判斷要展開、疊上來或打開合併面板。

## 0.30.0

### Minor Changes

- e7fdf91: `Workbench` 新增 `useWorkbench().show(viewId)`：把某個分頁設成它那一邊目前的分頁並打開那一邊（窄螢幕疊上來、手機打開合併面板），不改變分頁位置。新增 `useWorkbench().layout`、`onLayoutChange` 讀取目前版面，以及 `ref`（`WorkbenchHandle`：`show`、`toggle`、`resetLayout`、`getLayout` 等）讓 Workbench 外面也能呼叫。

## 0.29.0

### Minor Changes

- b80f894: 新增 `Workbench`：像 VS Code 的編輯器版面（頂列、檔案總管、主畫面、右側欄、下方面板），邊界可拖曳與用鍵盤調整，分頁可在右側欄與下方面板之間拖曳或用按鈕移動，Ctrl B／Ctrl J／Ctrl Alt B，版面記在瀏覽器並可還原；窄螢幕改成抽屜，手機上分頁合成固定在下半部的面板。`IconButton` 新增 `variant="quiet"`（32 px、無外框）。`TreeList` 新增 `density="compact"`（每列 28 px）與節點標記 `mark`。

## 0.28.0

### Minor Changes

- 3645cbd: AppShell 與 SideNav 的 `brand` 可以傳 `{ mark, name, href }`：側邊欄收合（72 px）時只顯示 logo，仍是回首頁的連結、`aria-label` 是完整名稱；展開或釘選時名稱在 logo 右邊淡入，logo 不移動。只傳文字時用第一個字放在強調色方塊裡當 logo；傳一個元素的舊寫法收合時整塊隱藏。

## 0.27.0

### Minor Changes

- 3e31067: InlineCode 新增 `look="name"`（名稱：強調色等寬字，沒有底色）與 `look="location"`（檔案:行號：灰色 13 px）；Markdown 自動套用，`[AI](ai:)` 變成新的 `AiMark`。IconButton 新增 `hint`（圓點加泡泡的第一次使用提示），`useTour` 新增 `tour.hint(text)`：用了提示的頁面不再自動打開導覽。

### Patch Changes

- 2853e62: 修正強調文字色（`--accent-text`）在預設強調色下變成黑色：打包工具（Vite、esbuild、lightningcss）會把 `tokens.css` 的 `#ffffff` 縮寫成 `#fff`，`setAccent()` 讀不懂 3 位數色碼，對比算不出來，一路混入黑色，所有連結和行內程式碼連結都變黑。現在讀 `--bg`、`--surface` 時接受 `#rgb`、`#rrggbb`、帶透明度的寫法與 `rgb()`；仍然讀不出來時，`--accent-text` 就用強調色本身，不往黑或白混。

## 0.26.0

### Minor Changes

- 4bda68b: AppShell 電腦版側邊欄預設不釘選：
  
  - 平常是 72 px 的圖示列，點圖示就能換頁；滑鼠停在上面或用 Tab 移進去時展開成 240 px，疊在內容上（內容不移動），離開、按 Esc 或選了頁面後收回。
  - 左下角新的圖釘按鈕釘選側邊欄：釘選後和以前一樣固定在內容旁邊，可以收合成 72 px。選擇記在瀏覽器；以前存過收合或展開的人當作已釘選，畫面不變。
  - 新的 `defaultPinned` 讓頁面一開始就釘選；SideNav 新的 `onPin`、`pinned`；新圖示 `push-pin`。

## 0.25.0

### Minor Changes

- 5d2bc51: 預設的強調色都達 4.5:1（當文字放在 `bg` 上，以及白字放在它上面）：
  
  - `AccentPicker` 的三個推薦色加深到剛好達標，色相不變：橘 `#b85a0e`（原 `#c4600f`）、綠 `#1a844a`（原 `#1b8a4d`）、青 `#0e827d`（原 `#0f8a85`）。
  - 教材主題（`data-theme="teaching"`）的預設強調色改為青 `#0e827d`，取代 `#0f766e`；hover、按下、淺底與 focus ring 依強調色換算重新算出，強調色文字就是 `#0e827d`，強調色底上的文字為白色。

## 0.24.0

### Minor Changes

- 1a1d289: DataTable 工具列與高度：
  
  - 放大表格的圖示移到工具列最右邊，不再單獨佔一列。
  - 工具列依表格自己的寬度換行（container query）：760 px 以上一列；以下搜尋框一列、其他按鈕一列；480 px 以下「排序」只寫層數，按鈕多時「篩選」「欄位」只留圖示。旁邊開著面板的窄表格在大螢幕上也照窄的排。原本小於 600 px 時搜尋框會被擠成 0 寬。
  - 沒有搜尋框時，`caption` 和按鈕同一列；直接放在 Card 標題下面時，按鈕放進 Card 的標題列。
  - 手機上不顯示「複製成 Markdown」。
  - 有頁碼的表格不限高度；所有表格的捲動框捲到底後，滾輪接著捲動整頁（拿掉 `overscroll-behavior: contain`）。
  - DataTable 填滿父元素的寬度。

## 0.23.0

### Minor Changes

- aa3bdf7: DataTable 多欄排序：
  
  - Shift＋點欄位標題（鍵盤 Shift＋Enter）把那一欄加成下一層排序；有兩層以上時標題寫出它是第幾層，螢幕閱讀器也會念。
  - 工具列新的「排序」按鈕直接寫出目前的排序（「排序：程式 ↑、ΔT ↓」，手機上寫層數），點開可以加一層、拖曳或 Alt＋↑ ↓ 調順序、切換方向、移除。
  - 排序寫進網址（`?sort=prog,-dt`，有 `urlKey` 時加前綴）；新的 `defaultSort`；`maxSort` 限制層數（預設不限）。
  - 新圖示 `sort-ascending`、`dots-six-vertical`。
- a14edc4: 表格的兩處外觀：
  
  - 表格裡（DataTable 的列與展開詳細、Markdown 表格）的 InlineCode 改成白底（`surface`）加 1 px 框線（`line`）。原本和斑馬紋偶數列同色，偶數列上看不出程式碼的範圍。段落、清單裡的 InlineCode 不變。
  - DataTable 的 `caption` 從 20 px 改成 17 px，和 Card 標題同一個大小。

### Patch Changes

- 6e419ac: 修正三個樣式錯誤：
  
  - AppShell 的「跳到主要內容」連結在畫面外時不再帶陰影；原本陰影滲進畫面，讓側欄品牌名稱上方（深色模式最明顯）有一塊較黑的區域。按 Tab 時照樣出現，並帶陰影與焦點框。
  - `Card` 設 `padding: false` 時，標題列、DataTable 的工具列、分段控制、頁碼和捲動提示保留 16 px 內距；原本標題和搜尋欄貼齊卡片邊緣。表格本身貼齊卡片左右兩邊，拿掉自己的左右框線與圓角。
  - DataTable 欄位設 `unit` 時，數字和單位之間有空格（「212.4 ms」）；原本格子是 flex，空格被丟掉，顯示成「212.4ms」。

## 0.22.0

### Minor Changes

- 17fc39f: CodeView：程式碼裡的名稱可以是連結。
  
  - 新的選填 `links`（`{ line, text, col?, href?, label? }`）：名稱保留語法色，加淡色虛線底線；按住 Ctrl 或 ⌘ 點擊才開啟，一般點擊只選取文字，觸控螢幕點一下就開啟。
  - `onLink(link, e)` 收到傳進來的同一個物件；`preview(link)` 在滑鼠或鍵盤焦點停 500 ms 後顯示預覽卡片。
  - 有名稱連結時整個程式碼只有一個 Tab 停留點：↑ ↓ 換行、← → 換連結、Enter 開啟、Esc 回到那一行。
  - 沒有 `col` 時只比對這一行第一個完整的名稱；對不上的連結不加，開發模式下警告原因。
- b49dcea: DataTable 和 Markdown 表格的操作一致：
  
  - DataTable：表頭的欄位邊框可以拖拉調整欄寬（鍵盤 ← →，Enter 或雙擊回到預設）；新的選填 `widthKey` 把拖出的寬度記在 localStorage。
  - DataTable：表格右上方的「放大表格」圖示（`zoom`，預設開），在最寬 1200 px 的對話框裡顯示同一張表，搜尋、篩選、排序、分頁沿用。
  - DataTable：工具列的「複製成 Markdown」圖示（`copy`，預設開），複製篩選後的全部列；新的選填 `copyText` 自訂內容、`onCopyError`。
  - Markdown 表格與 DataTable：在放大對話框裡點連結，會先做連結的事再關閉對話框。拖拉邊框、放大對話框、複製圖示改用同一份實作。

## 0.21.0

### Minor Changes

- a52da0f: 表格調整與全部展開：
  
  - Markdown 表格：表頭的欄位邊框可以拖拉調整欄寬（鍵盤 ← →，Enter 或雙擊回到依內容的寬度）；右上方的「放大表格」圖示在全寬對話框裡看整張表。
  - SectionGroup：「全部展開」「全部收合」合成一個圖示按鈕。新的 `bar={false}` 與新元件 `SectionGroupToggle`，把按鈕放到卡片標題列。
  - 圖示：新增 `corners-out`。

### Patch Changes

- 09c2354: Markdown 表格：名稱與路徑不再被拆成一字一行。Markdown 改用 `overflow-wrap: break-word`（原本 `anywhere` 讓表格以為每欄都能縮到一個字寬，把 `VirtualRouter._probe_neighbor` 這類名稱壓成一字一行）；格子裡的路徑不換行，指令在空白處換行並至少 16 em 寬；放不下時表格左右捲動。

## 0.20.0

### Minor Changes

- 76caee8: LayerGraph：新的選填 `resizable` 與 `heightKey`。架構圖下面多一條可以拖拉的把手：往下拖拉開層與層之間的距離，往上拖到比原本矮時改成框內上下捲動；鍵盤 ↑↓、Enter 或雙擊回到原本的高度。

## 0.19.0

### Minor Changes

- e16d430: Markdown 撐起整份概觀：
  
  - Markdown：`<details><summary>` 可收合的區塊（只放行這兩個標籤，屬性去掉；頁內搜尋找到時自動展開）。
  - Markdown：GitHub 的 `> [!NOTE]`、`[!TIP]`、`[!IMPORTANT]`、`[!WARNING]`、`[!CAUTION]` 用 Alert 顯示。
  - Markdown：表格格子裡的行內程式碼換行；表格不到 480 px 時每列一張卡片。
  - Markdown：新的選填 `schemes`，自訂 scheme（例如 `fn:`）交給 `linkHref` 與 `onLink`；`javascript:`、`data:`、`vbscript:` 一律擋掉。`topLevel` 可設 1 到 6。
  - Section：新的選填 `actions`，放在摘要右邊，點它不會開合；不到 480 px 時摘要移到標題下一行。
  - LayerGraph：新的選填 `toolbar`，頁面的控制項放在「圖／清單」同一列的左邊。

## 0.18.0

### Minor Changes

- 0f1ccf9: 可收合段落、Markdown 與 DetailList 寬面板：
  
  - 新元件 `Section`：可收合的段落，標題 20 px、右邊一行摘要、段落之間一條線、260 ms；`defaultOpen` 或 `open`＋`onOpenChange`、`id` 錨點自動展開、`lazy`、`storageKey`。預設收合的內容留在頁面上，頁內搜尋找到時自動展開。
  - 新元件 `SectionGroup`：一組 Section，上方有帶圖示的「全部展開」「全部收合」。
  - 新元件 `Markdown`：段落、標題（`#` 顯示成 h4）、粗體斜體、行內程式碼、程式碼區塊（CodeView）、連結、清單、引用、表格、水平線；不執行 HTML，連結只允許 http、https、mailto 與相對路徑；`linkHref`、`onLink`、`refHref`、`onRef`、`inline`、`size="small"`。
  - CodeView：新的選填 `copy`，標題列右邊的複製小圖示；`onCopy`、`onCopyError`。新的選填 `lineNumbers`。行號左邊留 12 px、和程式碼隔 16 px（原本貼著左邊框、隔 12 px）。
  - Markdown 的程式碼區塊：32 px 的矮標題列、沒有分隔線、沒有行號。
  - DetailList：新的選填 `labelWidth`（`'auto'` 或 px）與 `labelSize`（`'small'`、`'body'`）。
  - 圖示：新增 `arrows-out-line-vertical`、`arrows-in-line-vertical`。

## 0.17.0

### Minor Changes

- 8bea9f6: codemap 第 7 輪試用回饋：
  
  - LayerGraph：方框新的選填 `tag`（名稱右邊的短標籤，名稱先截斷、標籤完整，清單和螢幕閱讀器也帶上）與 `tagTone: 'warning'`（warning 色加鎖頭圖示）。有名稱會被截到不到 8 個字時（例如手機），標籤改到名稱下一行，方框加高到 76 px。
  - LayerGraph：線念「起點 到 終點，標籤」，不再念「→」；清單畫面上仍寫「→」。
  - CommandPalette：每筆說明最多兩行；面板最高延伸到視窗底部留 24 px（原本最高 560 px）。

## 0.16.0

### Minor Changes

- 1e412d0: codemap lab3 試用回饋：
  
  - MobileTabBar：每個圖示下方加一行 11 px 文字（選中的粗體），文字就是按鈕的名稱。只有圖示的樣式保留成 `labels={false}`；AppShell 用 `tabLabels` 傳下去。
  - TreeList：整棵樹只佔一個 Tab 停點。列裡的連結和按鈕不在 Tab 順序裡，在列上按 → 進入，← 或 Esc 回到列，↑ ↓ 到上下一列。第 5 層以後的「L5」標記滑過時顯示「第 5 層」。
  - CommandPalette：結果清單下方一行「共 N 筆」；新的選填 `total`，呼叫端截斷結果時寫「顯示 N 筆，另有 M 筆，請輸入更長的字」，螢幕閱讀器也念這一句。已列出結果、還在載入更多時，清單下方一行「搜尋中」。
  - CodeView：焦點在程式碼裡時，Home／End 到第一行／最後一行，PageUp／PageDown 一次 20 行；新的選填 `sections`，`[` `]` 跳到上一段／下一段並念出段落名稱。
  - Switch README：要讓點文字也能切換，把文字和開關包在同一個 `<label>` 裡。

### Patch Changes

- dea1d71: CodeView：螢幕閱讀器在行號後面念出行首縮排，例如「第 550 行，縮排 16 格：」，tab 念成「1 個 tab」。螢幕閱讀器會略過行首空白，Python 這類靠縮排表示區塊的程式原本聽不出一行屬於哪個 `if`。畫面和複製的內容不變。

## 0.15.0

### Minor Changes

- d6377b3: 強調色的文字對比保護：淺色主題選了淺色強調色時（例如 `#ffe066`），`accent-text` 由強調色混入黑色、每步 4%，直到對 `bg` 與 `surface` 都達 4.5:1（`#ffe066` → `#7a6c31`）；強調色本身已經達標時不變（預設 `#2457d6` 不變）。深色主題同樣改成對 `bg` 與 `surface` 都達 4.5:1。`accent` 本身（填色、進度條、選取框、色點）不受影響。Badge「進行中」的符號和 Alert（info）的圖示改讀 `accent-text`。

## 0.14.0

### Minor Changes

- 2a66f0d: codemap 第八輪回饋：
  
  - LayerGraph 清單檢視：每一條關係都能選取，包括連到共用項目、圖上沒有畫成線的關係。點一下、Enter 或空白鍵都會呼叫 `onSelectEdge`，和點圖上的線一樣；選中的那一行 `aria-pressed="true"`。
  - Tour：說明卡依序試目標下方、上方、右側、左側，選第一個放得進視窗而且不蓋住目標的位置；新增步驟選項 `keepVisible`，說明卡也不蓋住指定的內容（例如目標下方的表格）。都放不下時先捲動頁面，再不行才選蓋住目標最少的位置（原本是放在目標裡面）。
  - LayerGraph 手機寬度：圖要左右捲動時，一開始捲到方框的最左邊，不再停在標籤留下的空白；一開始有選取時捲到該方框，之後選取的方框不在畫面內時捲到看得到它。
  - LayerGraph 線上文字：標籤的位置要離自己的線比離其他線近，不會停在別條線旁；找不到這種位置時改成線上的編號圓點，圖的下方依編號列出完整文字，滑過或選取那條線時完整文字也浮在圖上（原本蓋在線上）。修正往上的線在方框右移後從方框後面穿過的錯誤。
  - ProjectSwitcher：專案名稱和狀態分開，寬度不夠時先截斷狀態；手機上只寫名稱，狀態用圓點，完整文字在 `aria-label` 和 `title`。圓點的形狀也表示狀態：即時實心、已過期空心、離線空心加斜線（10 px）。
  - 文件網站的 LayerGraph、Tour、DataTable、ProjectSwitcher 示範加上 codemap 的重現案例。

## 0.13.0

### Minor Changes

- 86dd423: LayerGraph：顯示或隱藏線上文字的控制預設改成 Switch 加文字「線上文字」（英文 Line labels），開著表示標籤顯示。`labelToggle="icon"` 保留原本的標籤圖示切換按鈕。

## 0.12.1

### Patch Changes

- a6b9352: codemap 第七輪回饋：
  
  - LayerGraph：往上的線的標籤靠近自己那條線，離自己的線比離其他線近，不再貼在別條線旁；清單的英文在逗號前不再多出空格。
  - Tabs：可以捲動時那一側邊緣淡出，選中的分頁自動捲進畫面。
  - CommandPalette：輸入新的文字或 `loading` 結束時，結果數和上次一樣也會重新播報。

## 0.12.0

### Minor Changes

- a7fd3e7: codemap 第六輪回饋：
  
  - LayerGraph：方框變窄後標籤和線的空間讓圖變寬時，縮小比例跟著重算（PM 原本只算一次，1366、1440 px 會變成左右捲動、右側方框被切掉）；標籤之間上下至少留 4 px；找不到不碰線的位置的標籤最後才放，蓋在線上時用實心底色；換行時逗號不放在行首。
  - Tabs、DataTable `summary`：`unit` 可以傳函式（單複數）；字串單位在數字是 1 時使用「1 <單位>」的翻譯，預設「筆」在英文是「1 row」。分頁的字不換行，放不下時整排左右捲動，不再互相重疊。
  - CommandPalette：新增 `noResultsText`，找不到結果時的提示文字，不算一筆結果。
  - LayerGraph `declared`：專案宣告的關係畫成長短交替的虛線，圖例「專案宣告的關係」（DC）；GraphLegend 加 `declared`。
  - LayerGraph：縮到 0.75 倍還放不下、改回左右捲動時，方框回到原本的寬度，名稱不截斷（WA）。
  - 匯出 `CountUnit` 型別。

## 0.11.0

### Minor Changes

- 99a6182: codemap 第五輪試用的修正。
  
  - LayerGraph：標籤找不到空位時沿自己的線找，再不行加高層間空隙、加大方框間距，不再壓到線；方框出去的線分散在整個寬度；同一層方框之間的線改從下方繞，不穿過方框；文字相同的標籤前面加來源；repo 外的方框不跟著變窄；`countLabel`、`sizeLabel` 可以是數量的函式，英文預設「1 call」「1 item」；清單檢視的關係按鈕名稱包含說明。
  - DataTable：不能換行的內容讓欄位自動加寬；手機卡片不再把名稱從中間斷開；「a / b 筆」由 CSS 畫，頁面文字只有一份；`fullText` 改成格子的 `aria-description`；列的名稱是第一欄。
  - CodeView：註解和字串裡的路徑可以變成連結（`refHref`、`onRef`）；英文介面的「Line 48: 」「Language: 」用半形冒號。DateRangePicker、TreeList 也是。
  - TopBar：手機上專案名稱先截斷，頁面標題不會只剩一個字。
  - Tour：步數「1 / 5」由 CSS 畫；目標比視窗高時開發警告。TextArea 字數同樣。
  - 全面檢查的修正：TreeList、DataTable 的 id 含空格時，`aria-owns`、`aria-controls` 仍找得到對象；焦點遞補用同一份清單算位置；`zh-CN` 等其他中文語系會用 app 加的翻譯；`format.fileSize(0)` 是「0 KB」；AppShell 平板的導覽抽屜在視窗變寬再變窄後不會自己打開。
  - tokens：寫死的顏色改成 token，數值不變：`on-solid`、`danger-ring`、`mark`、`scrim`、`scrim-strong`、`edge-shadow`、`file-*`。
  - LayerGraph：沿線找標籤位置時先比距離，較遠的位置不再逐一檢查；加大的方框間距在寬度改變時重新計算。DataTable：欄寬只在內容改變或字型載入後重新量，不再每次重繪都量。
  - Menu、DangerZone 預設的確認標題經過翻譯（英文「Delete?」）；NotificationBell 的未讀狀態螢幕閱讀器念得到；DatePicker 必填時告訴螢幕閱讀器；DateRangePicker 的日期跟著語言；Switch 觸控被捲動取消時圓點復原；dashboard 範本的摘要加上單位。
  - BarChart、LineChart 可以用鍵盤看每個數值；Calendar 支援方向鍵、Home、End、PageUp、PageDown；DatePicker 打到一半不顯示錯誤，離開欄位才顯示；FileUpload 的進度條有檔名；ProgressBar 新增 `aria-label`。

## 0.10.0

### Minor Changes

- cd96e15: - Tour：說明卡不再蓋住目標：上下放不下時先捲動頁面騰出位置，再不行放在目標右側或左側；新的一步會被螢幕閱讀器念出標題和說明。
  - DataTable：長文字依欄寬截斷（拿掉 20 em 上限）；隱藏欄位或內容改變後重新判斷是否要顯示捲動提示；篩選彈出框留在表格範圍內；新增欄位選項 `fullText`，滑過或取得焦點時顯示完整文字。
  - LayerGraph：清單檢視和線的名稱的分隔標點經過 `UI.t()`，英文介面用半形。TreeList 名稱的分隔也是。
  - Term：說明框留在詞所在的區塊（卡片、SplitPane 的一邊、主要內容區），不蓋到旁邊的面板。
  - FloatingPanel 內部新增 `boundary`。
  - LayerGraph：同一個方框收到多條有標籤的線時，每條線在兩層之間走自己的高度再轉彎，標籤緊貼在轉角旁，沒有線穿過標籤，標籤不截斷。圖比外框寬時先把方框變窄（最窄 120 px），再整張縮小（最小 0.75 倍），更小才左右捲動。
  - SplitPane：分隔線中間加上 10 × 40 px 的膠囊把手，滑過、拖拉或鍵盤移到時變強調色。
  - DataTable：有展開箭頭時，點列上任何地方都會展開或收合（連結、按鈕、勾選框除外），滑過時游標變手指。
  - ui check：整張縮小的元件（例如縮小後的 LayerGraph）裡，觸控範圍讀出祖先元素的 `transform`，照縮小後的大小判斷，不再誤報「比控制項大」。
  - LayerGraph：「圖／清單」左邊新增標籤圖示按鈕，讓使用者切換線上的文字全部顯示或滑過才顯示，選擇會記住；`edgeLabels: 'shown' | 'hover'` 設定一開始的狀態，`labelToggle={false}` 拿掉按鈕。縮小後觸控範圍仍是 48 px。
  - Icon：新增 `tag`。IconButton 新增 `filled`，按下或選取時用實心圖示。

## 0.9.0

### Minor Changes

- 7cdfbd9: - Tour：Tab 和 Shift + Tab 只在卡片的按鈕之間循環，不會跑到頁面上；Escape 關閉後焦點回到開啟前的元素。
  - TreeList、Tabs、RadioGroup：按住 Alt、⌘ 或 Ctrl 的方向鍵留給瀏覽器（Alt + ← 回上一頁）。
  - TopBar：觸控裝置不顯示 Ctrl K 提示；Mac 判斷先看 `navigator.userAgentData`。
  - 新增 `UI.format.fraction` 和 `UI.format.fractionLabel`：畫面上「6 / 6 筆」，螢幕閱讀器念「6 筆中的 6 筆」。DataTable 的筆數和 TextArea 的字數改用它。
  - DataTable：有長文字欄位時，每列左邊有展開箭頭，展開後在列下方列出長文字的全文；觸控裝置不再用滑過的 Tooltip（點一下會一直留在畫面上）。
  - `focusMain()`：標題不畫焦點框；鍵盤操作後標題左邊有 3 px 強調色條，滑鼠或觸控時不顯示。
  - TreeList：標籤的文字念在名稱裡，新增 `ariaLabel`；點有子項目的列（或按 Enter）同時展開或收合。
  - LayerGraph：共用項目的「N 個項目使用，共 M 次」也算其他共用項目的使用，和清單檢視一致。
- 0d5a351: - LayerGraph：新增 `external`（repo 外的項目）：畫在所有分層上方，虛線外框，名稱下方寫「repo 外」（`externalLabel`），沒有大小條；線、選取和清單和一般方框一樣。往下的線的標籤留在箭頭正上方的空隙，不再越過方框。
  - 新元件 SplitPane：主要區域和側邊面板之間可以拖拉的分隔線（`role="separator"`，← → 16 px、Home、End、雙擊或 Enter 回到預設寬度），兩邊有最小寬度（`minA`、`minB`），寬度用 `storageKey` 記住；960 px 以下上下排列。

## 0.8.1

### Patch Changes

- 339b776: 焦點救援（ActionBar、Tabs）：按下後變成停用的按鈕，焦點有時沒有移到旁邊的按鈕、留在 `body`。瀏覽器在下一次畫面更新時才把焦點移走，現在會在那時再檢查一次。
- 09d1537: CommandPalette、Tour：關閉時如果有關閉動畫，或電腦比較慢，焦點有時留在 `body`，沒有回到開啟的按鈕或新頁面的標題。現在關閉後會每一格畫面檢查，直到視窗真的移除（最多 2 秒）；焦點掉到 `body` 時移回開啟的按鈕，按鈕不在了就移到主要內容的標題。

## 0.8.0

### Minor Changes

- 68b7c0f: DataTable：欄位新增 `hidden?: boolean`（預設 `false`）。設為 `true` 的欄位一開始不顯示，仍列在「欄位」選單裡，勾選後顯示；給新的 `resetKey` 時欄位的勾選回到預設。

## 0.7.1

### Patch Changes

- 6119d5e: LayerGraph：標籤避開所有的線。往上的線的標籤一行放不下時換成 2 到 4 行，還是沒有位置就把兩層之間的空隙加高（每次 24 px，最多 144 px）；往下的線的標籤也一樣，先換到箭頭另一側。數字和單位不拆開。範例加上同一對方框同時有往下和往上的線、手機寬度的例子。

## 0.7.0

### Minor Changes

- e991df7: Accessibility from codemap's screen-reader, tablet and phone run. New `announce(text)` (one polite live region) and `focusMain()`. Focus never falls to the page: Tour and CommandPalette give it back to their opener on close (or move it to the new page's title when the opener is gone), Tabs keep it on the selected tab, ActionBar hands it to a neighbour when the pressed button goes away or turns disabled. Components announce: TreeList 「已展開，3 個子項目」, DataTable 「顯示 6 筆」, CommandPalette 「找到 6 筆結果」 and 「找不到…」, Tabs and SideNav the new page. AppShell has a 「跳到主要內容」 skip link. LayerGraph's line buttons sit in a group instead of an image, and labels are not read twice. CodeView reads line by line (「第 62 行」, not copied), names its code block, marks the target with `aria-current` and gets `ref.focusTarget()`. TreeList names are 「名稱，meta，path」, children sit in `role="group"`. Term reads 「說明 caller」, Tour 「第 1 步，共 5 步」, Tabs 「全部 26 個」. Touch screens: a Tooltip closes on a tap elsewhere or a scroll.
- 4f5890f: LayerGraph: a 「圖／清單」 switch shows every box and line as a selectable text list (`listView`, `listLabels`); the sideways scroll is remembered when the diagram comes back (`scrollKey`); a line up a layer keeps its label beside the lane, between the layers, instead of widening the diagram. AppShell: from 600 to 1024 px there is no sidebar; TopBar's new `onMenu` button opens the navigation in a drawer from the left (Drawer's new `side`).

## 0.6.1

### Patch Changes

- 2e8d631: MobileTabBar: back to icons only (T0), as before 0.6.0: no names under the icons, each tab named by its `aria-label`, the bar 60 px tall.

## 0.6.0

### Minor Changes

- 8f9e284: LayerGraph draws lines to a higher layer (for example a data channel back up through a shared item). The line leaves the source's side, runs up a lane beside the boxes and enters the target's side, the arrow pointing at the box: the left lane when the target is the leftmost box of its layer, the right lane otherwise, and from below when the target sits between two boxes. The diagram widens on that side; the label sits outside the lanes and never covers a box, another label or a line. These lines are selectable like the others (`selectedEdge`, `onSelectEdge`, hover, keyboard).
- f920576: MobileTabBar: every tab shows its name under the icon (12 px; the bar is 64 px tall), and the name is its accessible name. Tour on phones: the target scrolls up under the top bar and the card sits below it, above the bottom tabs, never covering either; a target too tall for both gets the card over its lower part, still above the tabs. Tour: the target now scrolls fully into view on every width (a smooth scroll stopped halfway under the modal's scroll lock).

### Patch Changes

- 4e7a669: From codemap's touch, dark-mode and keyboard run. InlineCode: a link on its own (no text beside it) gets the 48 px touch area on touch screens, like Term; links inside a sentence keep their line. Dark mode: code links mix 25% `ink` into `accent-text` and reach 5:1 on their chip (4.18:1 before). CodeView: a wrapped line's continuation has a 2 px bar in its indent, and lines break after commas, dots, opening brackets and operators, never inside `->`, `==` or `&&`. Scroll hint: 「向右捲動」 with a mouse, 「左右滑動」 on touch screens. CommandPalette: screen readers hear the kind first, 「環境變數 IBTRACE_SHM」, without the extra comma.
- 76f204a: LayerGraph: on touch screens the shared-item boxes no longer cover the whole page. Their enlarged touch area (::after) measured against the window because the box was `position: static`; it is `relative` now. Tooltip: closes when its trigger loses focus, only one is open at a time, and a closing Tooltip leaves at once instead of waiting for its entrance animation, so tabbing through cut-off DataTable cells no longer leaves Tooltips stacked. ui check: reports touch areas larger than their own control (they cover other controls) and no longer counts them as big enough targets.

## 0.5.0

### Minor Changes

- e17cbf2: DataTable: a long cell cut off on desktop shows its whole text in a Tooltip on hover or keyboard focus. A table wider than its container (e.g. beside a detail panel) gets a fade on the right edge and a 「左右滑動」 hint under it until the first sideways scroll. LayerGraph: shared items are small boxes under the diagram, selectable with the same `selected` and `onSelect`; the boxes that use the selected one show 「使用 N 次」 (`useLabel`). Tooltip: `wrap` for long text and `disabled`.

### Patch Changes

- 87d835f: Fixes from codemap's first-time-user feedback. Tabs: `unit` (and `TabItem.unit`) after each count, with a dev warning when a count has none. DataTable: `summary.unit` (default 「筆」) after the summary counts, 「筆」 after view counts, and no 「第 1–6 筆，共 6 筆」 line when everything fits on one page. LayerGraph: the legend lists only the kinds of line the diagram has; edge aria-labels drop the backticks; the 「左右滑動」 hint sits under the diagram instead of over a box and keeps its space after the first scroll. CodeView: the language reads 「C 語言」 instead of a lone 「C」, as plain muted text, and screen readers hear 「程式語言：C 語言」.

## 0.4.1

### Patch Changes

- 74d39d3: LayerGraph: a diagram wider than its box keeps scrolling at full size, now with a fade on the right while more is to the right and a 「左右滑動」 hint until the first scroll. Hovering a selectable line makes it darker and 2 px thicker and underlines its label.
- b036f55: Tour: measure the card when its popup mounts. 0.4.0 measured too early, saw a 0 px card and put it above a target almost as tall as the window, so it ran off the top. Now neither side fits and the card sits inside the target at the bottom center of the window.

## 0.4.0

### Minor Changes

- 9dc8165: LayerGraph: selectable edges. `LayerGraphEdge.id` (default `${from}->${to}`), controlled `selectedEdge` and `onSelectEdge`. A click on a line or its label selects it; again, or on the empty diagram, clears it. Tab, Enter or Space and Escape work on lines. Selecting a line clears the selected box and the other way round. Without `onSelectEdge` nothing changes.
  
  ui check lists LayerGraph's selectable lines as exempt touch targets: the label is the touch target.

### Patch Changes

- 5c08281: Tour: the card always stays inside the window, 12 px (`--space-3`) from every edge. When neither side of the target has room, it sits inside the target at the bottom center of the window; a card taller than the window scrolls its text and keeps the buttons at the bottom. A target taller than the window scrolls into view from its top.

## 0.3.0

### Minor Changes

- 9e7a950: Breaking: DataTable `format: 'percent'` no longer adds the % sign; add `unit: '%'` (as KpiCard). Rows hidden by filters, search, views or the summary are unchecked, so `bulkActions` only gets visible rows. Drawer `actions` can be `(requestClose) => …` so the footer 取消 asks before discarding changes. A collapsed SideNav parent opens its first page. Every check box uses the same drawn check, drawn only when it turns on.
  
  New ESLint rule `ui/no-tailwind-defaults` (error in `recommended`): Tailwind's own palette, radii and shadows, in className and in cn()/clsx()/cva() calls.

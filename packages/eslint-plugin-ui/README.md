# @seanyeh77/eslint-plugin-ui

讓用 `@seanyeh77/ui` 寫的程式碼守住設計系統規則的 ESLint 規則：只用 token 顏色（`no-raw-color`、`no-tailwind-defaults`）、用元件取代原生控制項（`no-native-controls`）、卡片裡不再放卡片（`no-nested-card`）、區塊之間的距離由 Page 和 Grid 決定（`no-custom-block-gap`）、日期金額經過 format（`use-format`）、DataTable 的 `onRowOpen` 要有 `rowHref`（`row-open-needs-href`）、每區最多一個主要按鈕（`one-primary-button`）、按鈕文字用動詞（`verb-labels`）、危險動作要確認（`danger-confirm`）、間距、字級、字體、圓角和陰影用 token（`no-raw-size`）。

## 安裝

```bash
npm i -D eslint @seanyeh77/eslint-plugin-ui
```

```js
// eslint.config.js
import ui from '@seanyeh77/eslint-plugin-ui';

export default [ui.configs.recommended];
```

設定用 typescript-eslint 的 parser 讀 `.js`、`.jsx`、`.ts`、`.tsx`（`.ts` 也要：介面文字常寫在 model 或訊息清單裡）。這個 parser 和它需要的 TypeScript 6 API 已經打包在套件裡，套件只依賴 ESLint，所以專案用 TypeScript 5、6 或 7 都能安裝，也不會換掉專案的 `tsc`。

## 規則

| 規則 | 等級 | 擋下什麼 |
| --- | --- | --- |
| `no-raw-color` | error | style、`fill`、`stroke` 和 Tailwind `[…]` 裡寫死的顏色 |
| `no-tailwind-defaults` | error | Tailwind 自己的色盤、圓角和陰影（`bg-gray-100`、`rounded-xl`、`shadow-lg`） |
| `no-native-controls` | error | 系統有元件取代的原生元素：`<select>`、`<table>`、`<dialog>`、`<progress>`、`<textarea>`、`<button>`（用 Button 或 IconButton）、`<a>`（用 Link），以及沒有 type 或 type 為 text、search、email、password、number、range、checkbox、radio、date、file、color、submit 的 `<input>`。帶 `ui-` 開頭 class 的原生元素（`<button className="ui-link-btn">`）和有 `hidden` 屬性的 `<input>`（看不到，例如由按鈕打開的檔案選擇）不算；檔案選擇改用 FileUpload 或 `useFilePicker`。`createElement('button', …)`、`h('button', …)` 也算（`document.createElement` 不算） |
| `no-nested-card` | error | Card 裡再放 Card |
| `no-custom-block-gap` | error | Page 或 Grid 裡自己設 `gap`、`margin` 的包裝 `div`（或 Card、Alert 自己的 margin），讓區塊之間的距離和頁面其他地方不同；改用 Page（Grid 的一欄放一個 Page），區塊之間一律是 `block-gap` |
| `use-format` | error | 自己寫的數字和日期文字：`toFixed()`（`Number(x.toFixed(2))` 這種取整數不算）、`toLocaleString()`、`toLocaleDateString()`、`Intl.NumberFormat`、`Intl.DateTimeFormat`；字串、模板和 JSX 文字裡的 `NT$`、`US$`、`HK$`、`€ 12`（TextField 的 `prefix="NT$"` 不算）；用 `getMonth()`、`getDate()` 拼的日期；模板裡自己加的 `+`、`-`、`−` 正負號。改用 `format.number`、`format.money`、`format.date`、`format.dateTime` 或 `Change` |
| `row-open-needs-href` | error | DataTable 有 `onRowOpen` 卻沒有 `rowHref`（列點了沒反應）；JSX 和 `h(UI.DataTable, {…})` 都檢查，有 `{...props}` 時不判斷 |
| `no-special-chars` | error | 可以用文字、數字、ASCII 標點或圖示取代的字元：非 ASCII 的符號（⚠ ▲ ▼ ✓ → ≤ × 表情符號）、① 這類數字、破折號、彎引號、中點、全形英數和全形「＋ ＝ ／ ～」。可以用：中文全形標點、° ‰ ² ³、減號「−」。`.ts`、`.js` 檢查所有字串（import 路徑、key、console、Error 訊息不算）；`.jsx`、`.tsx` 檢查會顯示的字串（JSX、屬性、`t()`、`toast()`、`announce()`、`label`／`title` 這類屬性），`{ all: true }` 檢查全部。警示和漲跌改用 `StatusGlyph` |
| `danger-confirm` | error | 沒有 `confirm` 的危險按鈕，`variant={x ? 'danger' : 'quiet'}` 也算 |
| `one-primary-button` | warn | 同一區第二個主要按鈕，條件式的 `variant` 也算 |
| `verb-labels` | warn | 「確定」「OK」「是」這類只回答對話框、不說明動作的按鈕文字；「送出」「儲存」這類動詞可以 |
| `no-raw-size` | warn | style 的 padding、margin、gap、fontSize、borderRadius、boxShadow、fontFamily 寫死數值（`padding: 12`、`'0.75rem'`），以及 Tailwind 任意值（`text-[13px]`、`p-[7px]`）；`0`、`auto` 和 `var(--…)` 不算 |

專案自己用 router 的連結或其他原生元素時，用 `allow` 放行：

```js
export default [
  ui.configs.recommended,
  { rules: { 'ui/no-native-controls': ['error', { allow: ['a', 'input[type=range]'] }] } },
];
```

## 文件

- 文件網站：<https://seanyeh77.github.io/ui-design-system/>
- 給 AI agent 的使用說明：[AGENTS.md](https://github.com/seanyeh77/ui-design-system/blob/main/AGENTS.md)

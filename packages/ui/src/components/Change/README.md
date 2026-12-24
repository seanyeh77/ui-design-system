# Change

## 用法

帶正負號、依正負上色的數字：股價、ETF 的漲跌（市場色，台灣預設紅漲綠跌），或帳目的收入、支出（收入綠、支出柔和紅）。好壞的變化（營收、錯誤率）用 KpiCard 的 `delta`；重點數字本身是賺賠時用 KpiCard 的 `sign`；表格的欄用 DataTable 的 `sign`。

```js
h(UI.Change, { value: 1.85, unit: '%' }); // 向上箭頭圖示 +1.85 %，紅色
h(UI.Change, { value: -15, decimals: 0 }); // 向下箭頭圖示 −15，綠色
h(UI.Change, { kind: 'money', value: -2340, currency: 'TWD' }); // −NT$ 2,340，支出色
```

- 正負號一定寫出來，顏色只是輔助；市場的漲跌另外加實心箭頭圖示（`caret-up`、`caret-down`），螢幕閱讀器念「上漲 1.85 %」。
- 市場色只看方向，和好壞無關。台灣、日本、中國是紅漲綠跌（預設）；給美國、歐洲的頁面在開頭呼叫一次 `UI.setMarketColors('green-up')`。
- `kind: 'money'` 不加箭頭：收入 `income`、支出 `expense`（比 `danger` 柔和，支出不是錯誤）。
- 四捨五入成 0 的不加符號、不上色（「持平」）。

## 細節

- 小數：`market` 預設 2 位，`money` 預設 0 位；`decimals` 可以改。`currency` 寫成金額（`+NT$ 52,000`），否則數字後面接 `unit`，中間一個不換行空格。
- 字：數字 Geist Mono、等寬；箭頭是字的 0.75 倍，在數字前面。
- 顏色 token：`market-up`、`market-down`（依 `setMarketColors` 指向 `market-red` 或 `market-green`），`income`、`expense`（依 `setMoneyColors` 指向 `money-green` 或 `money-red`）；淺色、深色和 teaching 主題都有 4.5:1。
- 表格：DataTable 欄位的 `sign: 'market' | 'money'` 用同樣的顏色和箭頭，搜尋和複製的文字也帶「+」。

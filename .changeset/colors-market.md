---
'@seanyeh77/tokens': minor
'@seanyeh77/ui': minor
---

新色票：圖表類別色 `chart-5`（紫）、`chart-6`（玫瑰）、`chart-7`（橄欖）；收入 `income`、支出 `expense`；市場漲跌 `market-red`、`market-green`，經由 `market-up`、`market-down` 使用（預設紅漲綠跌，`setMarketColors('green-up')` 改成綠漲紅跌）。

新元件 `Change`：帶正負號、依正負上色的數字（市場漲跌加 ▲ ▼，或收入支出）。KpiCard 的 `direction` 加 `'market'`：變化用市場色，寫「（上漲）」「（下跌）」。DataTable 欄位加 `sign: 'market' | 'money'`。

# BarList

## 用法

排行清單：每一列一個名稱（支出分類、商家），同一行寫金額和比例，下方一條細長條表示它和最大一列相比的大小；可以點一列看它的明細。比較幾個月的變化用 BarChart；一個總數分成幾份、要看整體比例用 DonutChart（兩者可以並排，`colors="category"` 讓顏色一致）。

```js
h(UI.BarList, {
  label: '本月支出分類',
  currency: 'TWD',
  colors: 'category', // 和旁邊的 DonutChart 同一套顏色；商家排行不給（一律 chart-1）
  items: [
    { label: '餐飲', value: 18420 },
    { label: '居家', value: 12900 },
    { label: '交通', value: 6350 },
  ],
  value: sel,
  onChange: setSel, // 點一列看那個分類的交易
});
```

- 由大到小排；長條長度依最大的一列，比例依全部的合計（只列前 10 名時用 `total` 給全部的合計）。
- 顏色：分類排行給 `colors="category"`，順序和 DonutChart 相同（`chart-1`、`2`、`3`、`5`、`6`、`7`，第 7 個起和「其他」`chart-4`）；商家這種沒有固定顏色的排行用預設 `'single'`（全部 `chart-1`）。
- 要能點時給 `value` 和 `onChange`：每一列變成按鈕（Tab、Enter），選中的列 `aria-pressed`。不給時只顯示。
- 金額依 `currency` 寫成「NT$ 18,420」，沒有時是數字加 `unit`；比例 1 位小數。數值不能是負的（收入和支出一起比用 BarChart 的 `signColors="money"`）。

## 細節

- 每一列：名稱（太長時截斷）、金額（Geist Mono）、比例（12 px 灰字）；下方 6 px 長條，後面是整列寬的淡色底軌（`ink` 7%），短的長條也看得出是整體的一小段。大於 0 的值長條至少 4 px。
- 可點的列滑過或選中時是 `surface-sub` 底色；一列約 54 px 高，觸控也夠大。
- 螢幕閱讀器：一個清單（名稱是 `label`），每一列念名稱、金額和比例。

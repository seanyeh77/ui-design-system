# DonutChart

## 用法

甜甜圈圖：一個總數分成幾部分（本月支出的分類、資產配置），中間寫總數，旁邊的圖例寫每一部分的金額和比例。比較類別的大小用 BarChart；看趨勢用 LineChart。

```js
h(UI.DonutChart, {
  label: '本月支出',
  centerLabel: '本月支出',
  currency: 'TWD',
  data: [
    { label: '居住', value: 18000 },
    { label: '餐飲', value: 12800 },
    { label: '購物', value: 5400 },
  ],
  value: sel,
  onChange: setSel, // 點一塊或圖例看子分類
});
```

- 最多 7 部分：超過時前 6 個保留，其餘加總成「其他」。由大到小排最好讀。
- 顏色依序 `chart-1`、`chart-2`、`chart-3`、`chart-5`、`chart-6`、`chart-7`；「其他」一律 `chart-4`（暖灰）。
- 要下鑽時給 `value` 和 `onChange`：圖例每一列變成按鈕（Tab、Enter），點那一塊也可以；選中的列 `aria-pressed`。不給時只顯示。
- 圖例的寬度不到 480 px（元件本身的寬度）時，圖例排到圓圈下面。

## 細節

- 圓圈直徑 `size` px（預設 180），每一塊之間 1.5 px 的 `surface` 分隔；滑過一塊或一列、或有選取時，其他塊變淡（圖例的字不變淡）。
- 中間：`centerLabel`（12 px 灰字）在上、總數（16 px Geist Mono 粗體）在下。金額依 `currency` 寫成「NT$ 48,200」，沒有時是數字加 `unit`。
- 圖例每一列：色塊、名稱、金額、比例（1 位小數）；觸控螢幕上一列 48 px 高。
- 螢幕閱讀器：圓圈本身隱藏，圖例是一個清單（名稱是 `label`），後面另有一個表格（項目、數值、比例）。

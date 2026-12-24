# ChartSwatch

## 用法

圖例的小色塊，放在頁面自己的文字裡：圓環圖旁邊的明細表，在名稱前面標出它在圖上的顏色。圖表自己的圖例已經有色塊，不用另外加；表示狀態用 Badge。

```js
h(UI.DonutChart, { label: '資產配置', currency: 'TWD', data: holdings });
h(UI.DataTable, {
  label: '持有明細',
  rows: holdings,
  columns: [
    { key: 'label', label: '資產', render: (r) => h('span', null, h(UI.ChartSwatch, { data: holdings, label: r.label }), r.label) },
    // …
  ],
});
```

- `data` 給和圖表同一個陣列（DonutChart 的 `data`、`colors="category"` 的 BarList 的 `items`），順序也相同；表格自己可以用別的順序，或只列其中幾項。
- LineChart、BarChart 的一組資料用 `color`（1 到 7）：那一組是第幾組，或它自己的 `color`。
- 只是色塊（`aria-hidden`）：後面一定寫名稱。
- 被 DonutChart 併進「其他」的項目，色塊是「其他」的顏色（`chart-4`）。

## 細節

- 10 px 的圓角方塊，和圖例相同，和後面的字相距 8 px。
- `label` 不在 `data` 裡時方塊是空的，開發時在 console 提醒。

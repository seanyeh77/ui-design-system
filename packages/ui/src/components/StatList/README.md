# StatList

## 用法

卡片裡並排的 2 到 4 個數字，例如氣溫和相對濕度：標籤在上，數值加單位在下。每個數字自己是一張卡片時用 KpiCard；文字的欄位（擁有者、日期）用 DetailList。

```tsx
<Card title="下一回合預測">
  <StatList
    items={[
      { label: '最高溫', value: 27.4, unit: '°C', decimals: 1, tone: 'warning', note: '接近上限' },
      { label: '離上限', value: 0.6, unit: '°C', decimals: 1, note: '上限 28 °C' },
      { label: '氣溫', value: 24.3, unit: '°C', decimals: 1, delta: 0.3 },
    ]}
  />
</Card>
```

- 項目之間只有間距。不要自己在數字上方、下方或中間加線。
- `value` 給數字，單位寫在 `unit`，金額用 `format: 'money'`。沒有資料時給 `null`，不要給 0：顯示灰色的「-」。
- `tone`（`warning`、`danger`）一定要有 `note` 寫出原因：狀態不只靠顏色。
- `delta` 是和上次的差，單位和數字相同（「+0.3 °C 較上次」），比較對象寫在 `compareLabel`。有好壞時給 `direction`（越低越好是 `'down'`），變化才會上色並寫出「（改善）」或「（變差）」。
- 本身沒有卡片，放在 `Card` 裡；和 KpiCard 不同，不縮寫成「萬」，也沒有折線。

## 細節

- 欄數依元件本身的寬度：4 項在 600 px 以上排 4 欄，3 項在 480 px 以上排 3 欄，更窄時都是 2 欄。5 和 6 項最多 3 欄，7 項以上最多 4 欄。
- 每欄最寬 240 px，欄距 24 px、列距 16 px：寬的卡片裡數字仍靠在一起，靠左。
- 標籤 14 px、`ink-muted`、一行，放不下時用「…」截斷，滑過、用鍵盤移到或點一下看全名。數字 24 px、Geist Mono；單位和 NT$ 用一般字體，是數字的 0.6 倍。
- 數字放不下時縮小，最小 14 px，同一列的基線不變。
- 畫成 `<dl>`：螢幕閱讀器念「氣溫，24.3 °C，+0.3 °C 較上次」。

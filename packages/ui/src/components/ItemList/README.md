# ItemList

## 用法

幾個同類的項目，各有名稱、一行說明和一個短的數值，例如元件和函式數、指令和逾時。要排序、篩選或比較好幾欄時用 `DataTable`；同一個項目的多個欄位用 `DetailList`。

```tsx
<ItemList
  code
  items={[
    { name: 'src/server', description: '處理 HTTP 請求', value: '18 個函式' },
    { name: 'curl', description: '下載更新檔', value: '沒有逾時', tone: 'warning' },
  ]}
/>
```

- `value` 是靠右的一個短數值，帶單位；長的文字放 `description`，會完整換行。
- 需要處理的項目給 `tone`（`warning` 或 `danger`）：數值用狀態色，並排到最前面的「需要注意」。`value` 要用文字說出問題，不能只靠顏色。
- `code`：名稱是路徑、函式或指令時用等寬字。
- 超過 10 項時先顯示 8 項，按「顯示其餘 N 個」在原地展開；頁內搜尋和 Tab 走到沒顯示的項目時自動展開。不用自己截斷。

## 細節

- 淡底（`surface-sub`）、沒有框和橫線。放在 `Section` 裡時用段落自己的底，不會有兩層。
- 名稱 14 px 半粗，說明 14 px 次要文字色，說明每行最多 42 個字寬。
- 全部項目都有 `tone`，或都沒有時，不分組、不寫小標題。
- 列印時全部顯示。

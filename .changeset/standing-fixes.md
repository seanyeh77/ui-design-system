---
'@seanyeh77/ui': minor
---

DataTable：沒有值的列（`null`、`undefined`、空字串、`NaN`）在兩個排序方向都排最後，`place` 不替它編名次。欄位新增 `valueText`，直接顯示 server 給的數字文字，排序和 `standing` 仍用數字。

修正：短文字和數字欄有 `fullText` 時欄寬量得太窄，內容被切掉。

---
'@seanyeh77/ui': minor
---

拿掉重複和舊的寫法，改寫方式如下（不改會編譯不過）：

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

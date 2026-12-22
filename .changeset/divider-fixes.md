---
'@seanyeh77/ui': patch
---

在放大的頁面裡（例如大螢幕的 ConsoleLayout）拖曳 DataTable 和 Markdown 表格的欄邊界、LayerGraph 的高度、Workbench 的邊界時，會跟著滑鼠走，不再偏移；DataTable 的欄寬也不會一開始拖就跳一段。Workbench 的邊界按 Enter 還原大小，Alt、Ctrl、⌘ 加方向鍵留給瀏覽器（例如 Alt ← 回上一頁），和其他分隔線一樣。

DataTable 寬度小於 960 px 時，把欄拖寬不再讓整張表變成卡片：維持表格，超出時左右捲動。

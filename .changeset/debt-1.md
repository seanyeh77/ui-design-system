---
'@seanyeh77/ui': patch
---

`styles.css` 和 `css/` 的檔案不含註解和縮排：`styles.css` 從 332 KB 變成 245 KB（gzip 從 70 KB 變成 38 KB），規則不變。Section 在寬度小於 480 px 時，摘要換到標題下面、完整顯示（這條規則之前被後面的規則蓋掉）。SplitPane 的寬度和其他元件用同一套儲存方式，同一個 `storageKey` 的面板會一起更新。Alert、Checklist、ZoneMap 在切換版面的那 1 px 不再出現兩種版面都不完整的情況。DataTable 的欄位加上或拿掉 `sign`、`secondary` 時，搜尋結果立刻更新；內部拆成多個檔案，用法不變。

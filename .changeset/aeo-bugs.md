---
'@seanyeh77/ui': patch
---

修正：LineChart 點數少時，滑過的感應區、讀數和狀態帶不再超出圖的左右邊。KpiCard 和 ProgressRing 只在第一次出現時從 0 數上來，之後 `value` 改變直接顯示新值。Alert 和 Toast 裡不能斷行的長字串會換行，不再被切掉。

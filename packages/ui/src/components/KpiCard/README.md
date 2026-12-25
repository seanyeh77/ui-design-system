# KpiCard

## 用法

KPI 卡片，放在 Dashboard 最上方，用 `Grid` 排成一列。本身就是卡片，不再包 Card。

```tsx
<Grid columns={4}>
  <KpiCard label="本月營收" value={12840000} format="money" delta={8.2} spark={revenue} />
  <KpiCard label="錯誤率" value={0.42} unit="%" decimals={2} delta={12} direction="down" compareLabel="較昨天" />
</Grid>
```

- 由上到下：標籤、大數字加單位、迷你折線（`spark`）、變化（`delta`）。
- 變化的顏色看好壞、不看方向：`direction` 是哪個方向比較好，預設 `'up'`（營收、人數）；錯誤率、回應時間、成本這種越低越好的指標設 `direction="down"`，下降就是綠色「改善」。`good` 只在要直接指定這次是好（`true`）或壞（`false`）時才給，會蓋過 `direction`。股價、淨值這種只有漲跌、沒有好壞的設 `direction="market"`：用市場色（預設紅漲綠跌），後面寫「（上漲）」「（下跌）」。
- 變化後面的比較期間寫在 `compareLabel`，預設「較上週」；期間選擇是「今天」時給「較昨天」。
- 單位寫在 `unit`（人、ms、%）；金額用 `format="money"`；百分比的指標，變化用 `deltaUnit="pt"`（「個百分點」）。
- 數字本身就是賺賠時給 `sign`：未實現損益、今日損益用 `sign="market"`（箭頭、正負號、市場色），收支結餘用 `sign="money"`（正負號、收入或支出色，沒有箭頭）。報酬率放在 `delta`，`compareLabel` 寫「報酬率」：

  ```tsx
  <KpiCard label="未實現損益" value={41000} format="money" compact={false} sign="market" delta={5.9} compareLabel="報酬率" />
  ```

- 沒有資料時 `value` 給 `null`，不要給 0：顯示灰色的「-」，螢幕閱讀器念「無資料」，不顯示單位和變化。
- 點了要看細節時給 `onClick`，整張卡變成按鈕，右上角有小箭頭；`actionLabel` 寫給螢幕閱讀器（「查看平均溫度的詳細分析」）。不要在外面包 `<button>`。
- 監控畫面的頂列用 `size="compact"`；一頁最重要的那一個數字用 `size="hero"`（見下方）。

## 細節

- 手機上在 `Grid` 裡兩張一排，是有圓角和陰影的卡片；單數時最後一張佔整排，數字放不下半排時全部改回一欄（貼齊螢幕左右的區段）。
- 內距和 Card 一樣（`--space-4`，16 px），KPI 列和下面的 Card、表格的第一欄對齊同一條左緣。
- 數字 31 px、Geist Mono、等寬數字；單位寫在數字後面，用一般字體（「個」「人」「天」不用 Geist Mono），一半大小、`ink-muted`。
- 大數字縮寫只出現在 KPI 卡片：1 萬以上寫成「1,284 萬」（`compact={false}` 可以關掉）；「萬」「億」和單位一樣是一般字體、一半大小、`ink-muted`，不和數字一樣大。金額顯示成「NT$ 1,284 萬」。`format="percent"` 只決定一位小數，% 用 `unit: '%'` 加上；`unit="%"` 沒給 `decimals` 時也是 1 位小數（2.1 寫「2.1 %」）。
- 標籤一行，放不下時用「…」截斷，同一排的數字才會對齊；滑過、用鍵盤移到、在觸控螢幕上點標籤時顯示全名，螢幕閱讀器一律念全名。有 `onClick` 的卡片在觸控螢幕上點了是打開細節：細節的標題要寫全名。數字縮小時那一行的高度和基線不變。
- 數字第一次出現時從 0 數上來（900 ms）；之後 `value` 改變時直接換成新值，即時更新的畫面不會一直重數。跳動途中用和最終值相同的單位和小數位數，寬度先保留給最終值，所以不會忽寬忽窄。
- `undefined` 和 `NaN` 也算沒有資料。`target`、`verdict`、`spark` 和 `onClick` 照常；判定是依這個數字算的，沒有資料時不要給 `verdict`。
- 卡片太窄、最終數字放不下時，字級自動從 31 px 縮小，最小 14 px。還是放不下時整個數字寫成「…」，滑過、用鍵盤移到或點一下看完整數字：不顯示切掉一截的數字。
- 變化：實心箭頭圖示表示方向，加百分比，後面接灰色「較上週（改善）」或「較上週（變差）」：好壞除了顏色也用灰色文字寫出來（WCAG 1.4.1），箭頭只表示方向。給了 `decimals` 時變化也用同樣的小數位數（`decimals={1}` 寫「0.4 個百分點」，不寫「0.40」）；沒給時百分比 1 位、百分點 2 位。`delta={0}` 沒有箭頭、不寫好壞，整行灰色。
- `sign`：寫法、顏色和念法跟 Change 相同（念「上漲 NT$ 41,000」）；箭頭是數字的一半大小。`sign="market"` 時 `direction` 預設 `'market'`，變化也寫正負號（「+5.9%」），不再加「（上漲）」。四捨五入成 0 時沒有箭頭、正負號和顏色。
- 螢幕閱讀器念最後的數字和單位（一段只給螢幕閱讀器的文字）；跳動中的數字不念。

## 主數字（`size="hero"`）

一頁最重要的那一個數字，一頁最多一張：數字 49 px（`text-display`，一般 KPI 31 px），單位一半大小；標籤在上、變化在下，和一般 KPI 一樣；下面是 `spark` 畫的面積圖，和卡片內容一樣寬、80 px 高（2 px `chart-1` 線、12 % 的 `chart-1` 填色、最後一點一個圓點）。沒給 `spark` 就沒有圖。

- 在 `Grid` 裡佔兩欄；Grid 窄於 760 px、只有一欄，或比例 Grid 在 960 px 以下排成一欄時，自己佔一整列。
- 數字一樣從 0 數上來；卡片太窄時字級縮小，同一般大小。

```tsx
<Grid columns={4}>
  <KpiCard size="hero" label="本月營收" value={1284000} format="money" delta={8.2} spark={revenue} />
  <KpiCard label="訂單" value={318} unit="筆" delta={3.1} />
  <KpiCard label="退貨率" value={1.8} unit="%" delta={-0.3} deltaUnit="pt" direction="down" />
</Grid>
```

## 緊湊版（`size="compact"`）

放進監控畫面頂列的小卡：標籤、22 px 數字、一行 12 px 灰字目標（`target`，例如「目標 0.5 °C 以下（示意）」）。不畫迷你折線。在 ConsoleLayout 頂列裡一排小卡一樣寬（放得下時平分，每張至少和內容一樣寬）；放在 `Grid` 時填滿格子。

- `verdict: { tone, text }`：判定。`success`（例如「預測準確」）時畫面上只有目標那一行，螢幕閱讀器仍會念判定；`warning`（「偏差變大」）或 `danger`（「需要校正」）時，目標那一行換成那個顏色的半粗字「偏差變大（目標 0.5 °C 以下（示意））」。不加符號、不加底色，用文字說出狀態。

```js
h(UI.KpiCard, {
  size: 'compact',
  label: '近 1 小時誤差',
  value: 0.9,
  decimals: 1,
  unit: '°C',
  verdict: { tone: 'warning', text: '偏差變大' },
  target: '目標 0.5 °C 以下（示意）',
});
```

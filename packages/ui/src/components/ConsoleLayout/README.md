# ConsoleLayout

## 用法

全螢幕監控畫面的版面：頂列、左邊主視覺、右邊側欄、主視覺下方的底列，填滿整個畫面、整頁不捲動。給常駐在大螢幕上、遠看的監控畫面；一般後台頁用 AppShell。

```js
h(UI.ConsoleLayout, {
  title: '設施監控',
  tags: h(UI.Tag, { icon: 'info' }, '示範資料'),
  status: 'AI 最佳化中',
  kpis: [h(UI.KpiCard, { key: 'e', size: 'compact', label: '預測誤差', value: 0.4, decimals: 1, unit: '°C', target: '目標 0.5 °C 以下' })],
  clock: '即時',
  main: h(UI.Card, { title: '設施分區' }, h(UI.ZoneMap, { label: '設施分區', zones: zones, fill: true })),
  side: [h(UI.Card, { key: 't' }, h(UI.TimeControl, timeProps))],
  bottom: h(UI.Card, { title: '進氣溫度' }, h(UI.LineChart, chartProps)),
});
```

- 頂列的字都是 16 px、同一個顏色：`status` 傳一般文字（例如「AI 最佳化中」），不要用 Badge 或狀態色。
- `kpis` 放 `KpiCard size="compact"`。
- 數字會一直變的畫面（即時、回放）加 `fixedTop`：頂列每一欄固定寬，不會左右跳。
- 卡片由頁面自己放（Card）；主視覺裡的 ZoneMap 或 FloorPlan 加 `fill` 撐滿卡片。
- 側欄的卡片保留自己的高度：不要給它們 `flex: 1` 或 `min-height: 0`，放不下時側欄自己捲動。
- 版面寬度小於 1100 px（`stackedBelow`）時排成一欄可以捲動的長頁；`mode` 可以固定成 `'console'` 或 `'stacked'`。
- 1440 × 900 以上整個版面等比放大，最多 1.5 倍；以下不縮小。

## 細節

- 頂列：左邊 `title`（整頁唯一的標題）和 `tags`（例如 `Tag icon="info"`「示範資料」）；右邊依序是 `status`、`kpis`、`clock`、全螢幕按鈕。放不下時右邊整組換到第二行，KPI 再放不下時自己換行；頂列不會比版面寬，主視覺讓出高度。
- `kpis` 放 `KpiCard size="compact"`，在頂列裡去掉卡片底色和陰影，中間用 1 px 線分開。
- `fixedTop`：頂列維持一行，KPI 每格 160 px、`clock` 112 px（`fixedTop={{ kpi: 180, clock: 96 }}` 可以改），`clock` 和全螢幕按鈕固定在最右邊。`status` 靠在 KPI 左邊，變長時只佔標題那一側。KPI 的標籤和目標、標題、`status` 太長時用「…」截斷；標題和 KPI 滑過、鍵盤移到或點一下看全文。畫面放不下所有 KPI 時每格一起變窄。排成一欄時沒有作用。
- 標題比整行還長時一律用「…」截斷。
- `main`：主視覺，例如裝 ZoneMap 的 Card；填滿左邊的格子，放不下時在卡片裡捲動。卡片裡是由上而下排的欄，ZoneMap 加 `fill` 就會撐滿卡片剩下的高度。
- `side`：側欄的卡片，由上到下，例如 TimeControl、EventTimeline。側欄 400 px（版面寬度小於 1280 px 時 360 px），放不下時側欄自己捲動。
- `bottom`：主視覺下方一列，高度跟著內容，例如裝 LineChart 的 Card；主視覺拿剩下的高度。沒有 `bottom` 時沒有這一列，主視覺一直到底，和側欄對齊。
- `extras: [{ id, node, minHeight? }]`：側欄放得下才出現的卡片，加在側欄最後面。依序量每張卡片自己的高度，放得進側欄剩下的空間才顯示，第一張放不下的和後面的都不顯示；側欄因此不用為了它們捲動。`minHeight`（選用）另外要求「邏輯高度」（畫面高度 ÷ 放大倍數）至少這麼高。沒顯示的卡片仍在畫面外排版、量高度，螢幕閱讀器和 Tab 都略過（`inert`）。
- 放大：1440 × 900 以上整個版面等比放大，倍數 = 寬 ÷ 1440 和 高 ÷ 900 的較小者，最多 1.5 倍；以下維持原大小、不縮小。寬是版面的寬，高是版面的高和視窗高度的較小者（版面被頁面撐高時不會因此放大）；排成一欄時不放大。裡面的元件（FloorPlan、LineChart、DataTable、SplitPane 等）在放大後照常量尺寸。
- 全螢幕按鈕（「全螢幕」／「離開全螢幕」）讓版面佔滿整個螢幕；瀏覽器沒有全螢幕功能時不顯示，`fullscreen={false}` 可以拿掉。
- 排成一欄（版面寬度小於 `stackedBelow`，預設 1100 px；或 `mode="stacked"`）：可以捲動的長頁，不放大。頂列第一行是標題、`tags`、`status`、`clock`、全螢幕按鈕（寬度小於 600 px 時不顯示），KPI 全部排在下面幾行（每格至少 190 px）；接著主視覺（最少 320 px 高）、側欄的卡片（每張至少 340 px 寬，放得下就並排）、底列、`extras` 的卡片（全部顯示，排法同側欄）。
- `mode="console"`：永遠是全螢幕版面，窄的時候主視覺會很窄；只在確定螢幕夠寬時用。
- 側欄、主視覺卡片和底列是定位過的捲動區：裡面只給螢幕閱讀器的文字（`.ui-visually-hidden`）跟著它們裁切，不會讓整頁多出捲動。
- 卡片由頁面自己放（Card），版面本身只有頂列有底色和陰影。
- 地標：`title` 是 `h1`；主視覺和底列在 `main` 裡，側欄是 `aside`（「側欄」）；排成一欄時頂列以下整欄都在 `main`。頁面不再另放 `h1` 或 `main`。

## 響應式的保證

在 360～2560 px 寬、640～1440 px 高的視窗裡（元件測試逐一檢查這個範圍裡的 27 種大小）：

- 頁面不會左右捲動；全螢幕版面時整頁也不會上下捲動。
- 頂列不會比版面寬。
- 卡片不會互相重疊；側欄的卡片不被切掉（放不下時側欄捲動）。
- 全螢幕版面的主視覺至少 700 px 寬（`stackedBelow` 預設 1100 px 的原因）。
- `extras` 只在放得下時出現。

頁面自己改版面時（例如另加 `className` 改高度）保持同樣的保證：不要把根元素改成跟著內容長高的全螢幕版面，要長頁就用 `mode="stacked"`。

```js
h(UI.ConsoleLayout, {
  title: '設施監控',
  tags: h(UI.Tag, { icon: 'info' }, '示範資料'),
  status: 'AI 最佳化中',
  kpis: [
    h(UI.KpiCard, { key: 'e', size: 'compact', label: '預測誤差', value: 0.4, decimals: 1, unit: '°C', target: '目標 0.5 °C 以下' }),
    h(UI.KpiCard, { key: 'p', size: 'compact', label: 'PUE', value: 1.42, decimals: 2, target: '目標 1.45 以下' }),
  ],
  clock: '即時',
  main: h(UI.Card, { title: '設施分區' }, h(UI.ZoneMap, { label: '設施分區', zones: zones, fill: true })),
  side: [h(UI.Card, { key: 't' }, h(UI.TimeControl, timeProps)), h(UI.Card, { key: 'e', title: '事件' }, h(UI.EventTimeline, eventProps))],
  bottom: h(UI.Card, { title: '進氣溫度' }, h(UI.LineChart, chartProps)),
  extras: [{ id: 'meters', node: h(UI.Card, { title: '各區進氣溫度' }, meters) }],
});
```

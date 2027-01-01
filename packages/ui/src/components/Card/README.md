# Card

## 用法

頁面上的區塊容器：每個區塊一張 Card，用 `Page`、`Grid` 排。放在 Page 或 Grid 裡時在頁面底色上：600 px 以上一圈 1 px 圓角框，手機沒有框、兩塊之間一條線（和 KpiCard 同一個 Grid 時是和 KPI 一樣的卡片，手機上是貼齊螢幕左右的區段）；其他地方是 `surface` 底、`shadow-card` 陰影、12 px 圓角的卡片。內距是 `card-padding`（依密度 12～24 px）。

```tsx
<Card title="每個程式的耗時" actions={<Button icon="download-simple">匯出</Button>} padding={false}>
  <DataTable label="每個程式的耗時" columns={columns} rows={rows} />
</Card>
```

- 卡片裡不放卡片。TreeList、KpiCard、Alert、SettingsSection、DangerZone 本身就有卡片樣式：單獨使用時直接當成區塊，不要再包一層；放進 Card 時會自動拿掉自己的陰影，TreeList 也拿掉底色。
- 一排卡片（課程、專案）：資訊（InfoLine）放 `footer`，它固定在卡片底部，說明文字長短不同時也在同一高度。卡片有自己的動作（「繼續」）時，按鈕也放 `footer`，用 `size="small"`：沒有按鈕的卡片資訊仍在同一行。不要放在 `children` 最後：`ui check` 會擋高度不一的按鈕。

  ```tsx
  <Card title="Docker 入門" href="/courses/docker" footer={<InfoLine items={['5 關', '約 6 小時']} />}>
    從執行第一個容器開始，學會部署自己的服務。
  </Card>
  ```

- 卡片代表一個頁面時給 `href`：整張都可以點，不另外放「查看課程」按鈕。
- 自己寫的區塊不要另外加陰影或框線，改用 Card；卡片裡要再分區時用 `surface-sub` 底色或分隔線。
- 卡片裡放表格時，DataTable 不給 `caption`，給 `label`；Card 什麼時候給 `title` 見 guidelines 的「常見頁面」。
- `padding={false}`：沒有內距，給整張卡片放表格或樹狀清單時用；表格上方可以放 `Tabs`。

## 細節

- `title` 和 `actions`：標題列，左邊標題，右邊按鈕。沒有 `title` 時按鈕一樣靠右，左邊不留空位。標題至少保留 8 個字：按鈕放不下時換到標題下一列、靠右，標題不會被截成「訂..」。
- `href`：連結蓋住整張卡片，名稱是 `title`，標題右邊有箭頭，600 px 以上滑過時是灰底，焦點外框畫在整張卡片上。`actions`、`footer` 和內容裡的按鈕疊在連結上面，可以單獨按。
- `padding: false` 時，標題列、分頁（Tabs）的字、DataTable 的工具列（含摘要）、頁碼和下方寫其他欄的那一行：有框的卡片裡留 16 px 左右內距，每種密度都一樣；`[2, 1]` 的窄欄沒有框，貼齊表格的左右邊；手機也沒有框，列的文字和標題對齊。沒有標題也沒有工具列時，表頭就是框的最上緣。表格本身貼齊卡片左右兩邊（拿掉表格自己的左右框線與圓角）。表格下方沒有頁碼和那一行時，最後一列直接到卡片底邊，不留空白，也不多一條底線。
- 手機上卡片版面的 DataTable 在頁面底色上，有沒有 `padding: false` 都一樣：文字和標題對齊，線和兩張 Card 之間的線同寬。表格是卡片最後一個內容時沒有下緣線；卡片最後接頁尾、說明文字或頁碼時才有。表格和上下的內容相距 8 px，不用自己加間距。
- DataTable 的 `label` 讓螢幕閱讀器念表格名稱，放大表格的對話框也用它當標題。`caption` 留給沒有包在 Card 裡、直接放在頁面上的表格。

```tsx
<Card title="流程" actions={<Button icon="funnel">篩選</Button>}>
  <Tabs … />
  <TreeList kind="plain" items={items} height={640} /> {/* 沒有自己的陰影 */}
</Card>
```

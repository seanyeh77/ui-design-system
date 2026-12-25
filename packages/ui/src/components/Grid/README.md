# Grid

## 用法

頁面內容的排版：`Page` 把區塊上下排開，`Grid` 把卡片排成等寬的欄，或依比例排成主要內容加側欄。不要自己寫 CSS grid。

```tsx
<Page>
  <Grid columns={[2, 1]}>
    <Page>
      <Card title="訂單內容">…</Card>
      <Card title="出貨紀錄">…</Card>
    </Page>
    <Card title="摘要">…</Card>
  </Grid>
  <Grid columns={4}>
    <KpiCard label="本月營收" value={12840000} format="money" />
    <KpiCard label="進行中專案" value={18} unit="個" />
  </Grid>
  <Card title="專案" padding={false}>
    <DataTable label="專案" columns={columns} rows={rows} />
  </Card>
</Page>
```

- `Page`：區塊之間 `block-gap`（24 px，緊湊密度 16 px，手機 8 px）。
- 比例 Grid 的窄欄（最多是另一欄的一半寬，例如 `[2, 1]` 的右欄）：裡面的 Card 沒有框，只在兩塊之間有一條線，線的上下都是 `block-gap`。`[3, 2]` 這類差不多寬的兩欄都有框。
- 主要內容加側欄（詳細頁的內容和摘要）：`<Grid columns={[2, 1]}>`，第一張卡片是主要內容；寬度小於 960 px 時變成一欄，側欄排到下方。各欄靠上對齊，不拉成一樣高。
- 一欄放好幾張卡片：把那一欄的卡片包在 `<Page>` 裡當成一格，卡片間距和頁面上其他上下相鄰的區塊一樣（`block-gap`）。不要用 Page 以外的元素自己排間距：不包 `div` 加 `gap` 或 `margin`（lint 規則 `ui/no-custom-block-gap`、`ui check` 都會擋）。
- 同一排卡片的高度：等寬的 Grid 一排拉成一樣高（`height="fill"` 的圖表撐滿剩下的高度），比例 Grid 靠上；要反過來時給 `align="stretch"` 或 `align="start"`。拉成一樣高時，一欄裡用 Page 疊的卡片平分多出來的高度（600 px 以上），那一欄和旁邊一樣高，下一個區塊離兩欄都是 `block-gap`：「左邊一張主卡、右邊一疊小卡」用 `Grid columns={[2, 1]} align="stretch"`，右欄包一個 Page。
- 沒有 12 欄或跨欄：等寬用數字，不等寬用比例。
- `Grid`：上下是 `block-gap`；左右的欄距是 `block-gap`，但至少 24 px，緊湊密度也不縮小，沒有框的窄欄和旁邊的文字不會讀成一行；收成一欄時上下是 `block-gap`。`columns` 是 1280 px 以上的欄數（1、2、3、4、6），較窄時：

| 寬度         | `columns={1}` | `2`  | `3`（預設） | `4`  | `6`  |
| ------------ | ------------- | ---- | ----------- | ---- | ---- |
| 1280 px 以上 | 1 欄          | 2 欄 | 3 欄        | 4 欄 | 6 欄 |
| 960–1279 px  | 1 欄          | 2 欄 | 3 欄        | 2 欄 | 3 欄 |
| 600–959 px   | 1 欄          | 2 欄 | 2 欄        | 2 欄 | 2 欄 |
| 600 px 以下  | 1 欄          | 1 欄 | 1 欄        | 1 欄 | 1 欄 |

600 px 以下，Grid 裡有兩張以上的 KpiCard 時兩張一排（`columns={1}` 和比例除外）：張數是單數時最後一張佔整排；有一張的數字縮到 20 px 仍放不下半排時，全部改回一欄。

`columns` 給比例（`[2, 1]`、`[3, 1]`、`[1, 2, 1]`）時：960 px 以上照比例，以下一欄。

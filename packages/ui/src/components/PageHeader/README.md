# PageHeader

## 用法

詳細頁（一筆訂單、一個專案）的頁首：那筆資料的名稱、狀態、一行重點資訊和操作。清單頁不用它。

```tsx
<AppShell nav={nav} value="orders" onNavigate={go}>
  <Page>
    <Breadcrumb items={[{ label: '訂單', href: '/orders' }, { label: '#1024' }]} />
    <PageHeader
      title="訂單 #1024"
      status={<Badge status="doing">出貨中</Badge>}
      meta={['建立於 2026/11/04（三）', '負責人 王小明']}
      primary={{ label: '出貨', onClick: ship }}
      actions={[{ label: '編輯', onClick: edit }]}
      more={[{ label: '刪除', danger: true, confirm: { title: '刪除訂單 #1024？' }, onSelect: remove }]}
    />
    <Grid columns={[2, 1]}>…</Grid>
  </Page>
</AppShell>
```

- `title` 是那筆資料的名稱（頁面唯一的 h1），這時 AppShell 不給 `title`；頂部列已有標題時 PageHeader 不給 `title`，只放狀態、資訊和操作。
- 操作：`primary` 最多一個實心按鈕；`actions` 是外框按鈕，最多 3 個；其他和危險操作放 `more`（「⋯」選單，危險項目會先確認）。
- 手機（小於 600 px）：只有 `primary` 保持按鈕，`actions` 收進「⋯」。標題自己一列，下一列左邊是狀態和資訊、右邊是按鈕。
- `status` 放 Badge，和 `meta` 在標題下同一行、同一個字級。
- `meta` 給陣列時以畫出來的小圓點隔開（不是「·」字元，複製和螢幕閱讀器是逗號），全形「）」後面圓點左邊不留空；給字串時也照這個規則調整，日期的「）」和時間之間不留空格（「（三）13:00」）。

## 編輯頁：改完要按「更新」才公開

```tsx
<PageHeader
  sticky
  title="第一個容器"
  status={<Badge tone={changes.length ? 'warning' : 'success'}>{changes.length ? `${changes.length} 項還沒更新` : '已是最新'}</Badge>}
  changes={changes} // [{ label: '預估時間', from: '30 分鐘', to: '20 分鐘', name: 'minutes' }]
  primary={{ label: '更新', onClick: publish, disabled: !changes.length }}
/>
```

- 狀態寫在 `status`，`primary` 一直顯示，沒有變更時 `disabled`。不要等有變更才加上按鈕或 Alert，下面正在編輯的內容會被往下推。
- `sticky`：按鈕捲出畫面後，頂部浮出一條 56 px 高的列，有狀態、`primary` 和「⋯」（600 px 以上加標題和 `actions`）；蓋在內容上，不推動內容。
- `changes`：狀態變成可以點的按鈕，列出每一項從什麼改成什麼；沒有 `from`（或 `to`）寫「空白」，兩個都沒給時只列名稱。`name` 是那個欄位的 `name`，點了捲到那裡並把焦點放進去；欄位在別的分頁時用 `onSelect` 先打開分頁。

## 細節

- 標題字重 700。手機 24 px，最多兩行；600 px 以上 31 px，一行；再長用「…」。600 px 以上，標題至少保留 8 個字，操作放不下時換到下一列靠右。
- 狀態和資訊 14 px（`text-compact`）、`ink-muted`，兩者間隔 16 px。
- 頁首和下面的內容間隔照 `Page`（32 px）。
- `labels.more` 換「⋯」按鈕的名稱（預設「更多操作」）。

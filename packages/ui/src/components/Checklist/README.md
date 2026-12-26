# Checklist

## 用法

要完成的檢查或待辦（提交前檢查、部署前確認、設定精靈的檢查項目）：分組列出每一項的狀態、名稱、一句結果和一個動作，每組和全部都有通過數，項目跑的時候即時更新。有順序的流程用 Stepper；很多筆結果要比較數值用 DataTable。

```tsx
const [open, setOpen] = useState<string | null>(null);

<Checklist
  label="提交前檢查"
  groups={[
    {
      id: 'env',
      title: '環境',
      items: [
        { id: 'ssh', title: 'SSH 連線', status: 'passed', result: '連線 38 ms', onOpen: () => setOpen('ssh') },
        { id: 'disk', title: '磁碟空間', status: 'running', onOpen: () => setOpen('disk') },
      ],
    },
    {
      id: 'test',
      title: '正確性',
      items: [{ id: 't2', title: '小測資 2', status: 'failed', result: '第 12 行輸出不同', onOpen: () => setOpen('t2') }],
    },
  ]}
/>
<Drawer open={open != null} onOpenChange={(o) => !o && setOpen(null)} title="小測資 2">
  <LogView label="小測資 2 的輸出" lines={lines} wrap />
</Drawer>
```

- `status` 是 `waiting`（等待中）、`running`（執行中）、`passed`（通過）、`failed`（失敗）、`error`（檢查本身出錯，不算通過也不算失敗）、`skipped`（已略過）；跑的時候更新它，通過數和進度條跟著變。
- 單一項目要寫自己的狀態字時給 `statusText: '通過（舊版）'`，要換色調再給 `tone: 'warning'`；算不算通過仍看 `status`。
- 放在 Card、Section 或 Drawer 裡時給 `bare`，不會變成卡片裡有卡片。
- `result` 只寫一句（「連線 38 ms」「第 12 行輸出不同」）；完整的輸出開在 Drawer（`onOpen`），不在列下面展開。
- 有 `onOpen` 時列的右邊有按鈕：失敗和出錯的是「看原因」，其他是「看輸出」，等待中的沒有。
- 每一項都屬於一組，組名幾個字；只有一組時也給組名。
- 畫面上不寫內部代碼（`s1.ssh_reachable`），寫名稱。

## 版面

- 最上面是全部的通過數（「6 / 9 通過」，有失敗時接「，1 失敗」紅字，有出錯時再接「，1 檢查出錯」警告色），下面一條分段條：一項一格，通過綠、失敗紅、出錯警告色、執行中強調色、等待中灰。
- 每組一張淺陰影的卡：組名在左、這組的通過數在右，下面是這組的分段條，再來是各列。
- 一列：Badge、名稱和結果、動作。元件自己的寬度小於 560 px 時結果換到名稱下面，Badge 和動作留在兩邊。
- `skipped` 不算進總數，也不在分段條上；項數寫在最後（「0 / 1 通過，1 失敗，2 已略過」）。一組全部略過時只寫「已略過」。`summary={false}` 拿掉最上面的總數（頁面已經寫了的時候）。

## 文字與無障礙

- 整份清單是有名稱的 `group`（`label`，預設「檢查項目」）；每組是以組名為名的 `section`，組名是 `h3`（`headingLevel` 可改）。
- 全部的通過數在 `role="status"` 裡，變化時螢幕閱讀器會念；分段條只是圖，數字已經寫出來。
- 按鈕念「看原因：小測資 2」，每列都分得出來。
- 狀態字用 `statusLabels` 換成自己的字。

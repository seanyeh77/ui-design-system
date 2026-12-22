# Stepper

## 用法

有順序的流程（關卡的階段、設定精靈、審核流程）：每一步都看得到，標出哪些完成、目前是哪一步（加一句說明和它的動作）、接下來是什麼。同一件工作的不同檢視用 Tabs；要藏起來的次要資訊用 Section；不要用 Accordion 做流程。

```tsx
<Stepper
  label="關卡進度"
  value="submit"
  steps={[
    { id: 'read', title: '了解題目' },
    { id: 'setup', title: '準備環境', status: 'skipped' },
    { id: 'submit', title: '提交程式', description: '上傳程式，系統會編譯並跑小測資。', action: <Button variant="primary">上傳程式</Button> },
    { id: 'tune', title: '改進效能' },
    { id: 'bench', title: '多節點評測', status: 'locked' },
  ]}
/>
```

- `value` 是目前這一步的 id：前面的步驟算完成，後面的算未開始；不適用、未解鎖的步驟給 `status: 'skipped'` 或 `'locked'`。
- `title` 是幾個字的名稱；`description` 一句話、`action` 一個按鈕（通常 `primary`），只在目前這一步顯示。
- 一頁一個 Stepper，放在頁首下面、Tabs 上面；不和另一套導覽（分頁列當步驟）一起用。
- 設定精靈一步一頁、頁面已有這一步的標題和按鈕時給 `compact`：一行「第 3 步，共 6 步」加步驟，不重複寫目前這一步，也不顯示 `description`、`action`。整頁的設定精靈直接用 AuthLayout 的 `steps`。
- 狀態用文字和標記形狀表示，不只靠顏色：完成是打勾、目前是實心強調色、未開始是空心圓、不適用是虛線圓、未解鎖是鎖。

## 版面

- 橫向（預設）：一行的編號圓圈和標題，中間有短線（完成之後的線是綠色），放不下時換行；下面一行用較大的字寫「第 3 步，提交程式」、說明和按鈕。狀態字只念給螢幕閱讀器（圓圈已經表示）。
- 元件自己的寬度小於 560 px 時（用 container query，看的是 Stepper 的外框，不是視窗）改成直向清單：左邊一條線串起圓圈，每一步寫標題和狀態字，目前這一步在原處多一句說明和按鈕。`orientation="vertical"` 不論寬度都是直向。
- `compact`：步驟名稱一行放得下時和橫向相同；放不下時（看實際寬度，不是固定斷點）只留一排圓圈，中間的線填滿寬度，名稱只念給螢幕閱讀器。`orientation="vertical"` 時沒有作用。
- 圓圈 24 px（直向 28 px），數字用等寬數字，置於圓圈正中間（文字框裁到數字的高度）。

## 文字

- 狀態字預設：完成、目前、未開始、不適用、未解鎖；`statusLabels` 換成自己的字。
- `label` 是整個 `nav` 的名稱，預設「進度」。目前這一步有 `aria-current="step"`；每一步念「第 3 步，提交程式，目前」。

<!-- @dsCard group="Navigation" -->

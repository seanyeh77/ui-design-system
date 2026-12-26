# FormGrid

## 用法

表單欄位排列：欄位一欄到底，由上往下填，最寬 560 px；按鈕在最下面靠右。合起來是同一件事的短欄位用 `FormRow` 排成一列。

```tsx
<FormGrid
  actions={
    <>
      <Button onClick={cancel}>取消</Button>
      <Button variant="primary" onClick={save}>儲存</Button>
    </>
  }
>
  <TextField label="名稱" required />
  <FormRow>
    <DatePicker label="開始日期" value={from} onChange={setFrom} />
    <DatePicker label="結束日期" value={to} onChange={setTo} />
  </FormRow>
  <TextArea label="說明" value={note} onChange={setNote} />
</FormGrid>
```

- 預設上下排。`FormRow` 只放 2 到 3 個很短、合起來是同一件事的欄位：開始和結束日期、縣市和區、有效期限和安全碼。
- 各自獨立的（名稱和 Email）、內容長的（網址、說明）、要上下對照的（新密碼和確認密碼）不放進 `FormRow`。
- 數量加單位用 `TextField` 的 `unit`，不用兩個欄位。
- 按鈕給 `actions`，和欄位的右邊切齊；`primary` 放最後。Drawer 和 Dialog 裡的按鈕用它們自己的底部。

## 細節

- 表單自己寬 480 px 以上時 `FormRow` 才橫排，各欄等寬；手機和 400 px 的 Drawer 裡是上下排。看的是表單的寬度（container query），不是視窗。
- `FormRow` 要放在 `FormGrid` 裡面。
- 欄位都填滿自己的欄寬，DatePicker 和 DateRangePicker 也一樣。

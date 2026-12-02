# Menu

## 用法

「⋯」選單：一列或一個項目的更多操作。按鈕旁的少量設定用 Popover。

```tsx
<Menu
  label="api-gateway 的更多操作"
  items={[
    { label: '重新命名', icon: 'pencil-simple', onSelect: rename },
    { label: '刪除', icon: 'trash', danger: true, confirm: { title: '刪除 api-gateway？' }, onSelect: remove },
  ]}
/>
```

- 危險選項（`danger: true`）自動移到最後，前面加分隔線，紅字（`danger-text`）。一定要給 `confirm`：按下時先跳確認對話框，確認後才執行 `onSelect`。
- 每個選項：圖示、文字、右邊的鍵盤快捷鍵（等寬字）。
- `label` 寫出是哪個項目的操作，給螢幕閱讀器。
- 要從外面控制開關時給 `open` 和 `onOpenChange(open, reason)`。
- 頂部列最多一個「⋯」（頁面本身的其他操作）。其他選單用自己的按鈕：切換角色這類給 `text`（目前的值加向下箭頭，例如「助教」），帳號放在 SideNav 的 `account`（頭像），或給 `trigger` 放自己的內容；這兩種都要給 `label`。
- `header`：選單最上面一行不能選的說明（「王小明，助教」）；`side="top"` 往上打開（側邊欄底部）。

## 細節

- 按鈕是無外框的「⋯」IconButton，打開時灰底。
- 選單預設在按鈕下方、右緣對齊；往左超出視窗時改成左緣對齊，下方放不下時改到上方。
- 打開動畫：從按鈕所在的角落放大，180 ms。
- 選項高 40 px，文字 `text-control`，和 Select、MultiSelect 的選項相同。
- 鍵盤：打開後焦點在第一個選項，↑ ↓ 移動，打字跳到開頭相符的選項，Esc 關閉並回到按鈕；點外面也會關閉。

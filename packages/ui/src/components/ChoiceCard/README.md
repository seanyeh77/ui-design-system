# ChoiceCard

## 用法

從幾張卡片選一個，每個選項需要一兩行說明時用（語言、難度、方案）；選項只有名稱時用 RadioGroup，選項多時用 Select。

```tsx
<ChoiceCard
  label="程式語言"
  value={lang}
  onChange={setLang}
  options={[
    { value: 'py', title: 'Python', note: '推薦', description: '語法簡單，適合第一次寫題。', meta: ['時間上限 3 倍', '記憶體 256 MB'] },
    { value: 'cpp', title: 'C++', description: '執行最快，適合時間限制緊的題目。', meta: ['時間上限 1 倍', '記憶體 256 MB'] },
    { value: 'go', title: 'Go', description: '標準函式庫完整。', disabled: true, reason: '這一題不支援 Go' },
  ]}
/>
```

- `label` 或 `aria-label` 一定要有一個（型別檢查）；值是 `value` 加 `onChange(value, event)`，非受控用 `defaultValue`，給 `name` 時隨表單送出。和 RadioGroup 一樣。
- 每張卡片：`title`（半粗）、`description` 一兩行（灰字）、`meta` 一行規格（陣列，每項一個短事實，中間畫圓點，數字是 Geist Mono）。規格不用特殊字元：倍數寫「時間上限 3 倍」，不用乘號。
- `note` 是標題旁的小字（`accent-text`、半粗），例如「推薦」。
- 不能選的選項給 `disabled` 加 `reason`，原因寫在卡片上（沒給 `reason` 時開發模式警告）。灰底灰字，方向鍵跳過。
- 2 到 6 張；全部沒有 `description` 也沒有 `meta` 時開發模式警告，改用 RadioGroup。

## 外觀

- 卡片排成格狀，每張至少 220 px，放得下幾欄就幾欄，窄螢幕一欄；卡片間距 12 px，內距上下 12 px、左右 16 px。
- 沒有選取圓圈。沒選的卡片 1 px `line` 邊框，滑過時變 `line-strong`；選中的卡片邊框 `accent`，再加 1 px 內陰影，看起來是 2 px 但不推動版面，右上角一個 22 px `accent` 圓形裡面白色勾（淡入加放大，減少動態時只淡入）。
- 焦點是共用的 2 px `focus` 外框。

## 鍵盤與螢幕閱讀器

- `role="radiogroup"`，每張卡片 `role="radio"`。Tab 進到選中的卡片（沒有選中時第一張可選的），方向鍵移到上一張或下一張並選取，頭尾相接，跳過停用的；按住 Alt、Cmd（Meta）或 Ctrl 時不處理。
- 卡片的名稱是 `title`；`note`、`description`、`meta` 和 `reason` 是它的說明（`aria-describedby`）。

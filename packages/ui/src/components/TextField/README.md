# TextField

## 用法

單行文字輸入，標籤在上、說明在下，錯誤在標籤右邊；其他屬性照原生 `<input>`。多行用 TextArea，搜尋用 SearchField。

```tsx
<TextField label="Email" type="email" required value={email} onChange={setEmail} error={emailError} />
```

- `onChange(value, event)`：第一個參數是新的文字，可以直接給 `setEmail`；需要事件時用第二個參數。
- 標籤一定要有，不要只靠 placeholder；不需要看到標籤時（工具列的搜尋）加 `hideLabel`，螢幕閱讀器仍念得到。
- 自己給的 `aria-describedby`、`aria-invalid` 會保留，和提示或錯誤合在一起。
- 錯誤：`error` 只寫哪裡錯，12 個字以內（「格式不正確」「已經有人使用」）；怎麼填寫在 `hint`，出錯時說明還在。錯誤在標籤右邊、只有一行，太長時變成「…」，點一下看完整內容，下面的欄位都不會動。離開欄位（blur）或送出表單時才設定，不在每次按鍵時設定；改正後立刻清掉。欄位多時用 `useFormErrors` 處理這些時機。
- 密碼：`type="password"` 自動有「顯示密碼」的眼睛按鈕；登入給 `autoComplete="current-password"`，註冊和重設給 `"new-password"`，規則寫在 `hint`（「至少 8 個字元」）。
- `labelEnd`：標籤那一行右端的連結，例如「怎麼取得金鑰」。連結會佔掉錯誤訊息的位置，只在很短時用。
- 必填：`required` 會在標籤後加紅色星號（`danger`）。
- 金額、數量和網址的固定部分寫在框裡，不寫進標籤或 placeholder：`prefix="NT$"`（框的開頭）、`suffix="元"` 或 `".example.com"`（框的結尾）、`unit="GB"`（緊接在輸入的字後面）。三者都是灰字，螢幕閱讀器跟著說明念。
- 可以自己輸入，也有幾個常用值時給 `options`：`options={[{ value: '30' }, { value: '60', label: '60 分（1 小時）' }]}`。清單只是捷徑，不限制輸入，選了之後填入 `value` 並觸發同一個 `onChange(value, event)`。只能選清單裡的值時用 Select。

## 細節

- 外框樣式：`surface-input` 底色、`line-strong` 邊框、`radius-md`。
- focus：2 px `focus` 實線外框（間隔 2 px），和其他控制項相同；邊框不變色。
- 錯誤時邊框變 `danger`，欄位內右側出現警示圖示，訊息用 `danger-text`，在標籤同一列（12 px）。用了 `hideLabel` 時沒有標籤列，錯誤取代欄位下方的說明。輸入框帶 `aria-invalid` 與 `aria-describedby`；錯誤訊息只在有錯誤時才放進頁面，是 `role="alert"` 的新節點，出現時念一次；同一句錯誤重新渲染不再念，換成另一句時念新的一句。說明（`hint`）是另一個節點，不會被念出。
- 停用：`surface-sub` 灰底、`ink-muted` 灰字、無邊框。
- 有 `prefix`、`suffix` 或 `unit` 時外框畫在外層，字和輸入框在同一個框裡（間距 8 px）；focus 外框圍住整個框。`unit` 跟著輸入的字移動，沒有字時接在 placeholder 後面。
- `options`：框的右端有下拉箭頭，位置和 Select 相同。點欄位、點箭頭或按 ↑ ↓ 打開清單，一律列出全部常用值，和目前的字相同的那一項標示為選取；沒有 `label` 時顯示 `value` 加 `unit`（「30 分」）。↑ ↓ 移動，Enter 選擇，Esc 只關閉清單；開始打字時清單關閉，不蓋住下面的欄位。清單關著時 Enter 照常送出表單。`type="password"` 不支援。

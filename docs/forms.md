# 表單

欄位的外觀和行為由元件處理；這裡是選哪個元件、怎麼排。

## 選哪個元件

| 要輸入的 | 元件 |
|---|---|
| 一行文字、Email、密碼 | `TextField` |
| 可以自己輸入，也可以從常用值選（時間上限、分數） | `TextField` 加 `options` |
| 多行文字 | `TextArea`（預設最多 200 字，最多長到 8 行） |
| 搜尋 | `SearchField` |
| 從清單選一個 | `Select`（選項超過 8 個自動加搜尋框）；選項要全部攤開在畫面上時用 `RadioGroup`；每個選項要一兩行說明時用 `ChoiceCard` |
| 有順序的清單，轉動選一個（時間、尺寸） | `WheelPicker` |
| 拖曳選一個大概的數字（大小、音量） | `Slider` |
| 從清單選多個 | `MultiSelect`；名稱、標籤這類使用者自由增加的才開 `creatable`，狀態、權限這類固定清單不開 |
| 勾選 | `Checkbox` |
| 是／否，立即生效 | `Switch` |
| 日期 | `DatePicker`（可以直接打 YYYY/MM/DD） |
| 日期範圍 | `DateRangePicker`（單一月曆加快捷範圍） |
| 檔案 | `FileUpload` |
| 強調色、主題 | `AccentPicker`、`ThemePicker` |

## 排列

- 標籤放在欄位上方，一定要有，不只靠 placeholder。
- 必填：標籤後加紅色星號（`required`）。
- 欄位排列用 `FormGrid`：一欄到底，由上往下填，最寬 560 px。只有 2 到 3 個很短、合起來是同一件事的欄位橫排（`FormRow`：開始和結束日期、縣市和區）；新密碼和確認密碼這類要對照的一律上下排。
- 錯誤寫在標籤右邊，只有一行：寫哪裡錯，12 個字以內（「已經有人使用」）；怎麼填寫在 `hint`，出錯時還在。太長時變成「…」，點一下看完整內容。有沒有錯誤，欄位的高度都一樣。離開欄位（blur）或送出時才顯示，不在每次按鍵時顯示；打到一半不算錯，改正後錯誤立刻消失（和 DatePicker 一樣）。錯誤出現時念一次（`TextField` 只在有錯誤時插入 `role="alert"` 的節點）。每一種欄位（TextField、密碼欄、TextArea、Select、MultiSelect、DatePicker）的錯誤都一樣：1.5 px 紅框、框內右側的警告圖示（在密碼的顯示按鈕、日曆按鈕、下拉箭頭之前），標籤右邊寫錯誤；都用各自的 `error` 傳入。用 `hideLabel` 時沒有標籤列，錯誤取代欄位下方的說明。
- 欄位多時用 `useFormErrors(values, validate)` 管錯誤的時機：離開欄位或送出時才顯示，送出時焦點移到第一個有錯的欄位。
- 編輯一筆資料而不離開列表：`Drawer`，按鈕固定在底部，有未儲存的修改時關閉前先在抽屜底部確認。
- 改完自動儲存的頁面（設定頁）沒有「儲存」按鈕；什麼時候存見 SettingsLayout 的「用法」。
- 一整頁的表單（Card 與按鈕位置）見 [guidelines.md](guidelines.md) 的「常見頁面」。

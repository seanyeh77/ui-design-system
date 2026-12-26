# PasskeyLogin

## 用法

用 passkey 登入或解鎖的整頁：主要按鈕「用 passkey 登入」，「或」下面是次要按鈕「使用登入碼」，按了同一張卡片換成輸入登入碼；帳號密碼用 LoginCard。

```tsx
<PasskeyLogin
  brand="專案中心"
  onPasskey={signIn}
  onCode={(code) => signInWithCode(code)}
  codeDescription="在已登入的裝置上查看登入碼。"
  error={error}
  loading={loading}
/>
```

- 解鎖頁給 `action="解鎖"`：標題和按鈕一起換（「用 passkey 解鎖」）；原因寫在 `description`（「閒置 15 分鐘，已自動鎖定。」）。
- 標題要寫得比 `action` 更清楚時給 `title`（「解鎖金庫」），按鈕仍用 `action`。說明裡的名詞要解釋時，`description`、`codeDescription` 給元素（裡面放 Term），指令用 `` ` `` 包起來。
- 次要動作（「稍後」）和沒有 passkey 時怎麼辦，放在 `children`：接在按鈕下面，輸入登入碼的畫面不顯示。
- 元件只有畫面：`onPasskey` 裡呼叫 `navigator.credentials.get()`，`onCode` 裡送出登入碼。沒有登入碼時不給 `onCode`，卡片只有一個按鈕。
- 錯誤寫原因加修正：`error.passkey` 在按鈕上方（「沒有完成驗證，請再試一次。」），不是驗證失敗、只是需要使用者處理時給 `{ tone: 'warning', title: '請重新登入', text: '登入已過期。' }`，`error.code` 在標籤右邊。送出新的一次時先把 `error` 設成 `null`，同樣的錯誤才會再念一次。
- 登入碼預設 6 位數字（`codeLength`），貼上時去掉空格和連字號；位數不對時不送出，標籤右邊寫「登入碼是 6 位數字，例如 123456」。有英文字母時給 `codeFormat="alphanumeric"`：大小寫照輸入的送出。

## 細節

- 版面和 LoginCard 相同（AuthLayout）：360 px 寬的卡片置中，品牌在卡片最上方。
- 換成輸入畫面時焦點到登入碼欄位；「返回」時焦點回到「使用登入碼」，並清掉輸入的內容。
- 登入碼欄位在手機開數字鍵盤（有英文字母時是一般鍵盤，不自動大寫、不自動更正），可以自動填入（`one-time-code`）。
- `loading` 時送出的那個按鈕轉圈、按了不送出，焦點留在按鈕上；還沒有按過時是畫面上的主要按鈕。另一個畫面不受影響：passkey 還在等待時可以改用登入碼。`onCode` 裡先取消還在等待的 passkey（`navigator.credentials.get({ signal })`），它的結果才不會蓋掉登入碼的 `loading` 和 `error`。

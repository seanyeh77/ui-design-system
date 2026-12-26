# LoginCard

## 用法

帳號密碼的登入頁：頁面底色（`bg`）上置中的卡片；自行註冊用 SignupCard，用 passkey 登入或解鎖用 PasskeyLogin，第一次設定這類頁面用 AuthLayout。

```tsx
<LoginCard
  logo={<img src="/logo.svg" alt="" />}
  brand="專案中心"
  onSubmit={({ account, password }) => login(account, password)}
  error={failed ? { password: '帳號或密碼不正確，請再試一次。' } : null}
  forgotHref="/forgot"
  loading={loading}
  providers={[
    { id: 'google', onClick: withGoogle },
    { id: 'keycloak', label: '使用 Keycloak 登入', href: '/auth/keycloak' },
  ]}
  links={[{ label: '註冊新帳號', href: '/signup' }]}
/>
```

- 錯誤寫在各欄位的標籤右邊：空著送出顯示「請輸入帳號／請輸入密碼」；帳密錯誤時把 `error.password` 設成「帳號或密碼不正確，請再試一次。」。
- 「忘記密碼」放在密碼框下面、登入按鈕上面（`forgotHref`）；連結不用問句。
- 送出時有錯：焦點移到第一個有錯的欄位，欄位用 `aria-describedby` 念出它的錯誤，一次一則，不會兩個 `role="alert"` 同時插話。`error` 從登入檢查回來時，焦點也移到那個欄位。
- 其他登入方式用 `providers`，排在表單下面、「或」之後。`google` 自帶標誌和文字；其他的（Keycloak、GitHub）給 `label`，有標誌給 `logo`，沒有時是鑰匙圖示。
- 只用 Email 登入時給 `accountType="email"`：欄位叫「Email」，手機開 Email 鍵盤，格式不完整時不送出。
- 「註冊新帳號」「先瀏覽課程」用 `links`，置中排在卡片最下面；不要自己在卡片下方放按鈕。
- `logo` 放產品標誌（32 px 高），在 `brand` 名稱左邊。

## 細節

- 整頁是 `<main>`，最小高度 100dvh，卡片上下左右置中；卡片和其他卡片一樣：淺色用陰影，深色和頁面同是純黑，靠 1 px 框線分開。
- 密碼欄右邊有眼睛按鈕「顯示密碼」，名稱不變，只用 `aria-pressed` 表示是否已顯示。
- `accountType="email"` 的 `autoComplete` 仍是 `username`：密碼管理員靠它和密碼配對。
- `description` 是標題下的一句話，例如「完成後會加入『資料結構』。」。
- `loading` 時登入按鈕轉圈、按了不送出，焦點留在按鈕上。
- 按 Enter 也會送出。

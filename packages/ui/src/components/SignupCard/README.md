# SignupCard

## 用法

自行註冊的整頁：名稱、Email、新密碼，和 LoginCard 同一種卡片；登入用 LoginCard，「請查看信箱」、忘記密碼這類頁面用 AuthLayout（範本：`ui add login`）。

```tsx
<SignupCard
  brand="專案中心"
  description="完成後會加入「資料結構」。"
  onSubmit={({ name, email, password }) => signUp(name, email, password)}
  error={taken ? { email: '這個 Email 已經註冊，請直接登入。' } : null}
  loading={loading}
  providers={[{ id: 'google', onClick: withGoogle }]}
  links={[{ label: '已有帳號，前往登入', href: '/login' }]}
/>
```

- 空的欄位、不完整的 Email、太短的密碼由卡片自己檢查，通過才呼叫 `onSubmit`；伺服器回來的錯誤用 `error`，寫原因和修正方式。
- 密碼規則一開始就看得到：預設「至少 8 個字元」，長度用 `minPassword` 改；還有其他規則時寫進 `passwordHint`，由伺服器檢查後放進 `error.password`。
- `providers`（Google、Keycloak 等）和 `links` 的寫法和位置同 LoginCard。
- 從「請查看信箱」回來修改 Email 時，用 `defaultValue={{ name, email }}` 帶回填過的內容；密碼要重新輸入。
- 名稱會給別人看時，用 `nameHint` 寫清楚誰看得到。

## 細節

- 名稱和 Email 送出前去掉前後空白，密碼照原樣送出。
- 密碼欄是 `autoComplete="new-password"`，密碼管理員會建議新密碼；右邊有「顯示密碼」按鈕，所以沒有「再輸入一次」的欄位。
- 有錯時焦點移到第一個有錯的欄位，一次念一則。

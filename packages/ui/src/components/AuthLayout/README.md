# AuthLayout

## 用法

登入前後的整頁（第一次設定、解鎖、輸入備援密語）：頁面底色上置中一張卡片，由上到下是品牌、設定精靈的步驟、標題、內容和按鈕；帳號密碼登入用 LoginCard，註冊用 SignupCard，passkey 登入或解鎖用 PasskeyLogin。

```tsx
<AuthLayout
  brand="專案中心"
  title="建立 passkey"
  description="建立 passkey 後才能繼續，之後用它登入。"
  value="key"
  steps={[
    { id: 'name', title: '名稱' },
    { id: 'key', title: '建立 passkey' },
    { id: 'phrase', title: '備援密語', status: created ? undefined : 'locked' },
  ]}
  actions={
    <>
      <Button variant="secondary" onClick={back}>
        上一步
      </Button>
      <Button variant="primary" disabled={!created} onClick={next}>
        下一步
      </Button>
    </>
  }
>
  <Button variant="primary" icon="key" onClick={create}>
    建立 passkey
  </Button>
</AuthLayout>
```

- 它是整頁（`<main>`，最小高度 100dvh）：不放進 AppShell、Page 或 Card。
- `steps` 只給有順序的設定精靈；`value` 是目前這一步，`title` 寫這一步的名稱。步驟的 `description`、`action` 不顯示：寫在 AuthLayout 的 `description` 和內容裡。
- 沒完成前不能往下時，後面的步驟給 `status: 'locked'`，而且「下一步」要給 `disabled`：`locked` 只是顯示。
- `description` 裡的名詞要解釋時給元素（裡面放 Term）；指令用 `` ` `` 包起來。
- 換到下一步後焦點留在按鈕上；整頁換網址時呼叫 `focusMain()`。
- 「返回登入」這類離開的連結用 `links={[{ label, href }]}`，置中排在最下面。忘記密碼、請查看信箱、設定新密碼的範本：`ui add login`。
- `actions` 的按鈕平分卡片寬度，「上一步」在左、「下一步」在右；同時間只有一個 `primary`。

## 版面

- 卡片 360 px 寬；有 `steps` 時 480 px。步驟名稱在 480 px 裡一行放不下、而頁面夠寬時，卡片加寬到 820 px，步驟排成一行；再放不下（手機、平板、名稱很長）時卡片維持 480 px，步驟只留圓圈（Stepper 的 `compact`）。
- 內距 28 px，各區之間 14 px。淺色用陰影，深色是 1 px 框線。
- `logo` 32 px 高，在 `brand` 左邊。

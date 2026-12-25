import * as React from 'react';
import { AuthLayout, Button, TextField } from '@seanyeh77/ui';
import { CheckMail } from './CheckMail';

/* Forgotten password: the email form, then 「請查看信箱」. The answer is the same whether or not the account exists, so
   the page does not tell strangers who has one. The link in the mail opens ResetPassword. */

export interface ForgotPasswordProps {
  brand?: React.ReactNode;
  /** Sends the reset link. Throw only when the server cannot be reached. */
  sendLink: (email: string) => Promise<void>;
  loginHref: string;
}

export function ForgotPassword({ brand, sendLink, loginHref }: ForgotPasswordProps) {
  const [email, setEmail] = React.useState('');
  const [error, setError] = React.useState<string>();
  const [loading, setLoading] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  if (sent)
    return (
      <CheckMail
        brand={brand}
        description={`如果 ${email} 有帳號，會收到重設密碼的連結。`}
        resend={() => sendLink(email)}
        onEdit={() => setSent(false)}
        loginHref={loginHref}
      />
    );
  return (
    <AuthLayout brand={brand} title="忘記密碼" description="輸入註冊時的 Email，我們會寄出重設密碼的連結。" links={[{ label: '返回登入', href: loginHref }]}>
      <form
        className="ui-auth-body"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('請輸入完整的 Email，例如 name@example.com');
          setLoading(true);
          try {
            await sendLink(email);
            setSent(true);
          } catch {
            setError('無法連線，請確認網路後再試一次。');
          } finally {
            setLoading(false);
          }
        }}
      >
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          value={email}
          error={error}
          onChange={(v) => {
            setEmail(v.trim());
            setError(undefined);
          }}
        />
        <Button variant="primary" type="submit" loading={loading} className="ui-auth-btn">
          寄出連結
        </Button>
      </form>
    </AuthLayout>
  );
}

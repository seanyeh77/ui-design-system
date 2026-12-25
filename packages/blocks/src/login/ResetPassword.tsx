import * as React from 'react';
import { AuthLayout, Button, TextField } from '@seanyeh77/ui';

/* The page the reset link opens: one new password. */

export interface ResetPasswordProps {
  brand?: React.ReactNode;
  /** Saves the password. Resolves to null, or to what is wrong and how to fix it (an expired link included). */
  save: (password: string) => Promise<string | null>;
  loginHref: string;
}

export function ResetPassword({ brand, save, loginHref }: ResetPasswordProps) {
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  return (
    <AuthLayout brand={brand} title="設定新密碼" links={[{ label: '返回登入', href: loginHref }]}>
      <form
        className="ui-auth-body"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          if (password.length < 8) return setError('密碼至少要 8 個字元');
          setLoading(true);
          try {
            setError(await save(password));
          } catch {
            setError('無法連線，請確認網路後再試一次。');
          } finally {
            setLoading(false);
          }
        }}
      >
        <TextField
          label="新密碼"
          type="password"
          autoComplete="new-password"
          hint="至少 8 個字元"
          value={password}
          error={error ?? undefined}
          onChange={(v) => {
            setPassword(v);
            setError(null);
          }}
        />
        <Button variant="primary" type="submit" loading={loading} className="ui-auth-btn">
          儲存並登入
        </Button>
      </form>
    </AuthLayout>
  );
}

import * as React from 'react';
import { LoginCard, type AuthProvider, type AuthLink, type LoginCardProps } from '@seanyeh77/ui';

/* Sign-in page. Pass the result of your sign-in check back as error: the cause and the fix, per field. */

export interface LoginProps {
  brand?: React.ReactNode;
  /** Resolves to null, or to the field errors (cause and fix). Throw only when the server cannot be reached. */
  signIn: (account: string, password: string) => Promise<LoginCardProps['error']>;
  accountType?: LoginCardProps['accountType'];
  forgotHref?: string;
  /** Other ways to sign in: [{ id: 'google', href: '/auth/google' }]. */
  providers?: AuthProvider[];
  /** 「註冊新帳號」. */
  links?: AuthLink[];
}

export function Login({ signIn, ...card }: LoginProps) {
  const [error, setError] = React.useState<LoginCardProps['error']>(null);
  const [loading, setLoading] = React.useState(false);
  return (
    <LoginCard
      {...card}
      loading={loading}
      error={error}
      onSubmit={async ({ account, password }) => {
        setLoading(true);
        try {
          setError(await signIn(account, password));
        } catch {
          setError({ password: '無法連線，請確認網路後再試一次。' });
        } finally {
          setLoading(false);
        }
      }}
    />
  );
}

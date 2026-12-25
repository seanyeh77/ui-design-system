import * as React from 'react';
import { SignupCard, type AuthProvider, type SignupCardProps } from '@seanyeh77/ui';
import { CheckMail } from './CheckMail';

/* Sign-up page: the form, then 「請查看信箱」. */

export interface SignupProps {
  brand?: React.ReactNode;
  /** Creates the account and sends the mail. Resolves to null, or to the field errors (cause and fix). */
  signUp: (v: { name: string; email: string; password: string }) => Promise<SignupCardProps['error']>;
  resend: (email: string) => Promise<void>;
  loginHref: string;
  providers?: AuthProvider[];
  description?: string;
}

export function Signup({ brand, signUp, resend, loginHref, providers, description }: SignupProps) {
  const [error, setError] = React.useState<SignupCardProps['error']>(null);
  const [loading, setLoading] = React.useState(false);
  const [sentTo, setSentTo] = React.useState<string | null>(null);
  // Kept for 「修改 Email」: the form comes back filled, without the password.
  const [filled, setFilled] = React.useState<{ name: string; email: string }>();
  if (sentTo)
    return (
      <CheckMail
        brand={brand}
        description={`信件已寄到 ${sentTo}，開啟信中的連結後就能使用帳號。`}
        resend={() => resend(sentTo)}
        onEdit={() => setSentTo(null)}
        loginHref={loginHref}
      />
    );
  return (
    <SignupCard
      brand={brand}
      description={description}
      defaultValue={filled}
      providers={providers}
      links={[{ label: '已有帳號，前往登入', href: loginHref }]}
      loading={loading}
      error={error}
      onSubmit={async (v) => {
        setLoading(true);
        try {
          const bad = await signUp(v);
          setError(bad);
          if (!bad) {
            setFilled({ name: v.name, email: v.email });
            setSentTo(v.email);
          }
        } catch {
          setError({ password: '無法連線，請確認網路後再試一次。' });
        } finally {
          setLoading(false);
        }
      }}
    />
  );
}

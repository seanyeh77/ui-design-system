import * as React from 'react';
import { AuthLayout, Button, toast } from '@seanyeh77/ui';

/* 「請查看信箱」, after a sign-up or a password reset. Needs a <Toaster /> on the page. */

export interface CheckMailProps {
  brand?: React.ReactNode;
  /** What was sent and what to do: 「信件已寄到 name@example.com，開啟信中的連結後就能使用帳號。」 */
  description: string;
  /** Sends the mail again. Throw when it could not be sent. */
  resend: () => Promise<void>;
  /** Back to the form, to correct the address. */
  onEdit: () => void;
  loginHref: string;
}

export function CheckMail({ brand, description, resend, onEdit, loginHref }: CheckMailProps) {
  const [loading, setLoading] = React.useState(false);
  const again = async () => {
    setLoading(true);
    try {
      await resend();
      toast('已重新寄出');
    } catch {
      toast('無法寄出，請確認網路後再試一次', { tone: 'danger' });
    } finally {
      setLoading(false);
    }
  };
  return (
    <AuthLayout
      brand={brand}
      title="請查看信箱"
      description={description}
      actions={
        <>
          <Button onClick={onEdit}>修改 Email</Button>
          <Button loading={loading} onClick={again}>
            重新寄送
          </Button>
        </>
      }
      links={[{ label: '返回登入', href: loginHref }]}
    />
  );
}

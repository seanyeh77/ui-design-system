import * as React from 'react';
import { AuthLayout, type AuthLink } from '../AuthLayout/AuthLayout';
import { Button } from '../Button/Button';
import { TextField } from '../TextField/TextField';
import { tr } from '../../i18n';
import { QuietErrors } from '../../internal/Field';
import { AuthProviders, isEmail, useFocusFirstError, type AuthProvider } from '../../internal/auth';

export interface SignupCardProps {
  /** The product's mark (an <svg> or <img>, 32 px tall) beside the brand name. */
  logo?: React.ReactNode;
  /** Product name above the title. */
  brand?: React.ReactNode;
  /** Default 「註冊」. */
  title?: string;
  /** One sentence under the title: 「完成後會加入『資料結構』。」; `backticks` are code. */
  description?: React.ReactNode;
  /** Other ways to sign up, under the form after 「或」: [{ id: 'google', onClick }, { id: 'keycloak', label: '使用 Keycloak 登入', href }]. */
  providers?: AuthProvider[];
  /** What the name and email start with, e.g. when the reader comes back from 「請查看信箱」 to correct the address. Never
   *  the password. */
  defaultValue?: { name?: string; email?: string };
  /** Under the name: who sees it (「會顯示在成員清單」). */
  nameHint?: string;
  /** The shortest password, in characters. Default 8. */
  minPassword?: number;
  /** Under the password: its rules. Default 「至少 8 個字元」. */
  passwordHint?: string;
  /** Receives the name, email (both trimmed) and password once each passes the card's own check. */
  onSubmit: (v: { name: string; email: string; password: string }) => void;
  /** Errors from your server, shown under each field: the cause and the fix (「這個 Email 已經註冊，請直接登入」);
   *  `backticks` are code. Focus moves to the first field with an error when it arrives. */
  error?: { name?: string; email?: string; password?: string } | null;
  /** Text links centered at the end of the card: 「已有帳號，前往登入」. */
  links?: AuthLink[];
  /** The sign-up is running: the button shows a spinner and ignores presses, keeping focus. */
  loading?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** A centered sign-up page: name, email, a new password with its rules in sight, errors under each field, then other
 *  ways to sign up (Google). The same card as LoginCard. */
export function SignupCard(p: SignupCardProps) {
  const id = React.useId();
  const [name, setName] = React.useState(p.defaultValue?.name ?? '');
  const [mail, setMail] = React.useState(p.defaultValue?.email ?? '');
  const [pass, setPass] = React.useState('');
  const [tried, setTried] = React.useState(false);
  const min = p.minPassword ?? 8;
  const nBad = name.trim() ? undefined : tr('請輸入名稱');
  const mBad = !mail.trim() ? tr('請輸入 Email') : isEmail(mail) ? undefined : tr('請輸入完整的 Email，例如 name@example.com');
  const pBad = !pass ? tr('請輸入密碼') : pass.length < min ? tr('密碼至少要 {n} 個字元', { n: min }) : undefined;
  const focusFirst = useFocusFirstError([
    [id + 'n', p.error?.name],
    [id + 'm', p.error?.email],
    [id + 'p', p.error?.password],
  ]);
  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!nBad && !mBad && !pBad) p.onSubmit({ name: name.trim(), email: mail.trim(), password: pass });
    else
      focusFirst([
        [id + 'n', nBad],
        [id + 'm', mBad],
        [id + 'p', pBad],
      ]);
  }
  return (
    <AuthLayout logo={p.logo} brand={p.brand} title={p.title || tr('註冊')} description={p.description} links={p.links} className={p.className}>
      <QuietErrors.Provider value>
        <form className="ui-auth-body" onSubmit={submit} noValidate>
          <TextField
            id={id + 'n'}
            label={tr('名稱')}
            value={name}
            onChange={setName}
            autoComplete="name"
            hint={p.nameHint}
            error={(tried && nBad) || p.error?.name}
          />
          <TextField
            id={id + 'm'}
            label="Email"
            type="email"
            value={mail}
            onChange={setMail}
            placeholder="name@example.com"
            autoComplete="email"
            error={(tried && mBad) || p.error?.email}
          />
          <TextField
            id={id + 'p'}
            label={tr('密碼')}
            type="password"
            value={pass}
            onChange={setPass}
            autoComplete="new-password"
            hint={p.passwordHint ?? tr('至少 {n} 個字元', { n: min })}
            error={(tried && pBad) || p.error?.password}
          />
          <Button variant="primary" type="submit" loading={p.loading} className="ui-auth-btn">
            {tr('註冊')}
          </Button>
        </form>
      </QuietErrors.Provider>
      <AuthProviders providers={p.providers} />
    </AuthLayout>
  );
}

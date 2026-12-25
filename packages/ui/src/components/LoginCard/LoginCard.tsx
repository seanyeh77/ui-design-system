import * as React from 'react';
import { AuthLayout, type AuthLink } from '../AuthLayout/AuthLayout';
import { Button } from '../Button/Button';
import { TextField } from '../TextField/TextField';
import { Link } from '../Link/Link';
import { tr } from '../../i18n';
import { QuietErrors } from '../../internal/Field';
import { AuthProviders, isEmail, useFocusFirstError, type AuthProvider } from '../../internal/auth';

export interface LoginCardProps {
  /** The product's mark (an <svg> or <img>, 32 px tall) beside the brand name. */
  logo?: React.ReactNode;
  /** Product name above the title. */
  brand?: React.ReactNode;
  /** Default 「登入」. */
  title?: string;
  /** One sentence under the title: 「完成後會加入『資料結構』。」; `backticks` are code. */
  description?: React.ReactNode;
  /** Other ways to sign in, under the form after 「或」: [{ id: 'google', onClick }, { id: 'keycloak', label: '使用 Keycloak 登入', href }]. */
  providers?: AuthProvider[];
  /** What people sign in with. 'account' (default): the field 「帳號」, any text. 'email': the field 「Email」, with the
   *  email keyboard on phones and a check of the address. */
  accountType?: 'account' | 'email';
  /** Receives the account (or the email) and password when both are filled. */
  onSubmit: (v: { account: string; password: string }) => void;
  /** Errors from your sign-in check, shown under each field: the cause and the fix; `backticks` are code. Focus moves to
   *  the first field with an error when it arrives. */
  error?: { account?: string; password?: string } | null;
  /** Adds 「忘記密碼」 beside the password label. */
  forgotHref?: string;
  /** Text links centered at the end of the card: 「註冊新帳號」, 「先瀏覽課程」. */
  links?: AuthLink[];
  /** The sign-in is running: the button shows a spinner and ignores presses, keeping focus. */
  loading?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** A centered sign-in page: account or email, password with show-password, 「忘記密碼」 beside the password label, errors
 *  under each field, then other ways to sign in (Google, Keycloak) and links to sign-up. Pass error = { account, password } from your
 *  sign-in check. */
export function LoginCard(p: LoginCardProps) {
  const pwId = React.useId();
  const userId = React.useId();
  const [user, setUser] = React.useState('');
  const [pass, setPass] = React.useState('');
  const [tried, setTried] = React.useState(false);
  const email = p.accountType === 'email';
  const uBad = !user ? (email ? tr('請輸入 Email') : tr('請輸入帳號')) : email && !isEmail(user) ? tr('請輸入完整的 Email，例如 name@example.com') : undefined;
  const pBad = pass ? undefined : tr('請輸入密碼');
  const focusFirst = useFocusFirstError([
    [userId, p.error?.account],
    [pwId, p.error?.password],
  ]);
  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!uBad && !pBad) p.onSubmit({ account: email ? user.trim() : user, password: pass });
    // The first field with an error reads it (aria-describedby): one message at a time.
    else
      focusFirst([
        [userId, uBad],
        [pwId, pBad],
      ]);
  }
  return (
    <AuthLayout logo={p.logo} brand={p.brand} title={p.title || tr('登入')} description={p.description} links={p.links} className={p.className}>
      <QuietErrors.Provider value>
        <form className="ui-auth-body" onSubmit={submit} noValidate>
          <TextField
            id={userId}
            label={email ? 'Email' : tr('帳號')}
            type={email ? 'email' : 'text'}
            value={user}
            onChange={setUser}
            placeholder={email ? 'name@example.com' : tr('Email 或帳號')}
            // Also for an email: password managers pair username with current-password.
            autoComplete="username"
            error={(tried && uBad) || p.error?.account}
          />
          <TextField
            id={pwId}
            label={tr('密碼')}
            labelEnd={
              p.forgotHref ? (
                <Link href={p.forgotHref} className="ui-login-forgot">
                  {tr('忘記密碼')}
                </Link>
              ) : null
            }
            type="password"
            value={pass}
            onChange={setPass}
            autoComplete="current-password"
            error={(tried && pBad) || p.error?.password}
          />
          <Button variant="primary" type="submit" loading={p.loading} className="ui-auth-btn">
            {tr('登入')}
          </Button>
        </form>
      </QuietErrors.Provider>
      <AuthProviders providers={p.providers} />
    </AuthLayout>
  );
}

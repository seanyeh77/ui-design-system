import * as React from 'react';
import { tr } from '../../i18n';
import { Alert } from '../Alert/Alert';
import { AuthLayout } from '../AuthLayout/AuthLayout';
import { Button } from '../Button/Button';
import { TextField } from '../TextField/TextField';
import { QuietErrors } from '../../internal/Field';
import { includeIcons } from '../../icons/store';
import phKey from '../../icons/ph/key';

includeIcons(phKey);

export interface PasskeyLoginProps {
  /** The product's mark (an <svg> or <img>, 32 px tall) beside the brand name. */
  logo?: React.ReactNode;
  /** Product name at the top of the card. */
  brand?: React.ReactNode;
  /** What the page does, a verb: 「登入」 (default) or 「解鎖」. The title and the buttons use it: 「用 passkey 解鎖」. */
  action?: string;
  /** One sentence under the title: 「閒置 15 分鐘，已自動鎖定。」 */
  description?: string;
  /** The passkey button was pressed: start navigator.credentials.get() here. */
  onPasskey: () => void;
  /** Receives the sign-in code once it has codeLength digits. Leave it out when there is no sign-in code: the card then
   *  has only the passkey button. */
  onCode?: (code: string) => void;
  /** Digits in the sign-in code. Default 6. */
  codeLength?: number;
  /** One sentence over the code field on where to find the code: 「在已登入的裝置上查看登入碼。」 */
  codeDescription?: string;
  /** Errors from your check, the cause and the fix; `backticks` are code. passkey: over the passkey button. code: under
   *  the code field, which takes focus. */
  error?: { passkey?: string; code?: string } | null;
  /** The check is running: the button of the view on screen shows a spinner and ignores presses, keeping focus. */
  loading?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** A centered sign-in or unlock page with a passkey: 「用 passkey 登入」, and 「使用登入碼」 that turns the same card into the
 *  code field with 「返回」. Account and password: LoginCard. */
export function PasskeyLogin(p: PasskeyLoginProps) {
  const action = p.action || tr('登入');
  const n = p.codeLength ?? 6;
  const [byCode, setByCode] = React.useState(false);
  const [code, setCode] = React.useState('');
  const [bad, setBad] = React.useState(false);
  // The error on screen when 「返回」 was pressed: about a code that is gone, so not shown again.
  const [old, setOld] = React.useState<string>();
  const sent = p.error?.code === old ? undefined : p.error?.code;
  const field = React.useRef<HTMLInputElement>(null);
  const codeButton = React.useRef<HTMLButtonElement>(null);
  const view = byCode && !!p.onCode;
  const valid = new RegExp(`^\\d{${n}}$`).test(code);
  const err = bad && !valid ? tr('登入碼是 {n} 位數字，例如 {example}', { n, example: '1234567890'.repeat(Math.ceil(n / 10)).slice(0, n) }) : sent;

  // The button pressed goes away with its view: focus goes to the code field, and back to 「使用登入碼」.
  const lastView = React.useRef(view);
  React.useEffect(() => {
    if (lastView.current === view) return;
    lastView.current = view;
    (view ? field : codeButton).current?.focus();
  }, [view]);
  // An error from the check arrives after the request: focus the field, which reads it.
  const lastErr = React.useRef(p.error?.code);
  React.useEffect(() => {
    if (lastErr.current === p.error?.code) return;
    lastErr.current = p.error?.code;
    if (p.error?.code) field.current?.focus();
  }, [p.error?.code]);

  if (view) {
    return (
      <AuthLayout logo={p.logo} brand={p.brand} title={tr('輸入登入碼')} description={p.codeDescription} className={p.className}>
        <QuietErrors.Provider value>
          <form
            className="ui-auth-body"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              setBad(!valid);
              setOld(undefined);
              if (!valid) field.current?.focus();
              else if (!p.loading) p.onCode?.(code);
            }}
          >
            <TextField
              ref={field}
              label={tr('登入碼')}
              value={code}
              // Codes are often pasted with a space or a hyphen in the middle.
              onChange={(v) => setCode(v.replace(/[\s-]/g, ''))}
              placeholder={tr('{n} 位數字', { n })}
              inputMode="numeric"
              autoComplete="one-time-code"
              error={err}
            />
            <Button variant="primary" type="submit" loading={p.loading} className="ui-auth-btn">
              {action}
            </Button>
            <Button
              variant="quiet"
              className="ui-auth-btn"
              onClick={() => {
                setByCode(false);
                setCode('');
                setBad(false);
                setOld(p.error?.code);
              }}
            >
              {tr('返回')}
            </Button>
          </form>
        </QuietErrors.Provider>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout logo={p.logo} brand={p.brand} title={action} description={p.description} className={p.className}>
      {p.error?.passkey ? <Alert tone="danger">{p.error.passkey}</Alert> : null}
      <Button variant="primary" icon="key" loading={p.loading} className="ui-auth-btn" onClick={p.onPasskey}>
        {tr('用 passkey {action}', { action })}
      </Button>
      {p.onCode ? (
        <>
          <div className="ui-pklogin-or">{tr('或')}</div>
          <Button ref={codeButton} variant="secondary" className="ui-auth-btn" onClick={() => setByCode(true)}>
            {tr('使用登入碼')}
          </Button>
        </>
      ) : null}
    </AuthLayout>
  );
}

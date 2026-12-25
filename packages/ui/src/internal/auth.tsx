import * as React from 'react';
import { tr } from '../i18n';
import { devWarn } from './dev';
import { Icon } from '../icons/Icon';
import { includeIcons } from '../icons/store';
import phKey from '../icons/ph/key';
import { Button } from '../components/Button/Button';

includeIcons(phKey);

/** Another way to sign in: a button under the form of LoginCard and SignupCard. */
export interface AuthProvider {
  /** 'google' brings its mark and 「使用 Google 帳號繼續」; any other id needs a label. */
  id: string;
  /** 「使用 Keycloak 登入」. */
  label?: string;
  /** Its mark, an <svg> or <img>, shown 18 px. Without one: a key icon. */
  logo?: React.ReactNode;
  /** The address that starts its sign-in. */
  href?: string;
  /** Starts its sign-in from the page. */
  onClick?: () => void;
  /** Its sign-in is running: a spinner, and presses do nothing. */
  loading?: boolean;
}

// Google's mark in its own colors, as its sign-in branding rules ask; the same in light and dark.
const GoogleMark = () => (
  <svg viewBox="0 0 48 48" width={18} height={18} aria-hidden="true">
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
);

/** 「或」 on a line, then the provider buttons: after the form. */
export function AuthProviders({ providers }: { providers?: AuthProvider[] }) {
  if (!providers?.length) return null;
  return (
    <>
      <div className="ui-auth-or">{tr('或')}</div>
      {providers.map((p) => {
        const google = p.id === 'google';
        devWarn(!google && !p.label, 'LoginCard', `the provider "${p.id}" has no label: give it one, e.g. 「使用 Keycloak 登入」.`);
        return (
          <Button key={p.id} className="ui-auth-btn ui-auth-provider" href={p.href} loading={p.loading} onClick={p.onClick}>
            {p.loading ? null : (p.logo ?? (google ? <GoogleMark /> : <Icon name="key" size={18} />))}
            {p.label ?? (google ? tr('使用 Google 帳號繼續') : p.id)}
          </Button>
        );
      })}
    </>
  );
}

/** Enough of an address to send to: something, an @, a domain with a dot. The server has the last word. */
export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

/** Moves focus to the first field with an error when a new error arrives from the server; returns the mover, for the
 *  form's own check. fields: [input id, its error], in order. */
export function useFocusFirstError(fields: [string, string | undefined][]) {
  const key = fields.map(([, e]) => e ?? '').join('\u0000');
  const last = React.useRef(key);
  const focusFirst = (list: [string, unknown][]) => {
    const hit = list.find(([, bad]) => bad);
    if (hit) document.getElementById(hit[0])?.focus();
  };
  React.useEffect(() => {
    if (key === last.current) return;
    last.current = key;
    focusFirst(fields);
  });
  return focusFirst;
}

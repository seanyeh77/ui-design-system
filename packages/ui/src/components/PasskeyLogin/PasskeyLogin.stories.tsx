import * as React from 'react';
import * as UI from '../../index';

export default { title: 'Pages/PasskeyLogin', component: UI.PasskeyLogin, parameters: { layout: 'fullscreen' } };

function Demo(props: Partial<UI.PasskeyLoginProps>) {
  const [error, setError] = React.useState<UI.PasskeyLoginProps['error']>(null);
  return (
    <UI.PasskeyLogin
      brand="示範帳本"
      codeDescription="在已登入的裝置上查看登入碼。"
      onPasskey={() => setError({ passkey: '沒有完成驗證，請再試一次。' })}
      onCode={(code) => setError(code === '123456' ? null : { code: '登入碼不正確或已過期，請重新產生一組。' })}
      error={error}
      {...props}
    />
  );
}
/** Sign in: the passkey, or a code from a signed-in device (123456 here). */
export const SignIn = { render: () => <Demo /> };
/** Unlock: action changes the title and the buttons. */
export const Unlock = { render: () => <Demo action="解鎖" description="閒置 15 分鐘，已自動鎖定。" /> };
/** No onCode: the passkey button alone. */
export const PasskeyOnly = { render: () => <Demo onCode={undefined} /> };

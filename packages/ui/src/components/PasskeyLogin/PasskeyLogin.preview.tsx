import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Pages', height: 540, bodyStyle: 'padding: 0' };

export function Demo(props: Partial<UI.PasskeyLoginProps>) {
  const [e, setE] = React.useState<UI.PasskeyLoginProps['error']>(null);
  return (
    <UI.PasskeyLogin
      brand="示範帳本"
      codeDescription="在已登入的裝置上查看登入碼。"
      error={e}
      onPasskey={() => setE({ passkey: '沒有完成驗證，請再試一次。' })}
      onCode={(code) => setE(code === '123456' ? null : { code: '登入碼不正確或已過期，請重新產生一組。' })}
      {...props}
    />
  );
}

export default function Preview() {
  return <Demo />;
}

import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Pages', height: 540, bodyStyle: 'padding: 0' };

export default function Preview() {
  const [e, setE] = React.useState<UI.LoginCardProps['error']>(null);
  const [ok, setOk] = React.useState(false);
  return (
    <>
      <UI.LoginCard
        brand={
          <>
            <span style={{ width: 24, height: 24, borderRadius: 6, background: 'var(--accent)' }} />
            專案名稱
          </>
        }
        forgotHref="#"
        error={e}
        onSubmit={(v) => {
          if (v.account === 'demo' && v.password === '1234') {
            setE(null);
            setOk(true);
          } else {
            setOk(false);
            setE({ password: '帳號或密碼不正確，請再試一次。' });
          }
        }}
      />
      {ok ? <div style={{ textAlign: 'center', marginTop: -40, fontSize: 13 }}>登入成功（示範帳號 demo，密碼 1234）</div> : null}
    </>
  );
}

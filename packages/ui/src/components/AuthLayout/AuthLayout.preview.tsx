import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Pages', height: 540, bodyStyle: 'padding: 0' };

const STEPS = [
  ['name', '名稱', '帳本的名稱會顯示在每一頁。'],
  ['data', '資料位置', '選擇資料存放的資料夾。'],
  ['key', '建立 passkey', '建立 passkey 後才能繼續，之後用它登入。'],
  ['phrase', '備援密語', '把 12 個單字抄在安全的地方。'],
  ['import', '匯入資料', '可以略過，之後在設定裡匯入。'],
  ['done', '完成', '設定完成，可以開始使用。'],
];

export default function Preview() {
  const [i, setI] = React.useState(2);
  const [made, setMade] = React.useState(false);
  const blocked = i === 2 && !made;
  return (
    <UI.AuthLayout
      brand="示範帳本"
      title={STEPS[i][1]}
      description={i === 2 && made ? 'passkey 已建立，可以繼續。' : STEPS[i][2]}
      stepsLabel="設定進度"
      value={STEPS[i][0]}
      steps={STEPS.map((s, n) => ({ id: s[0], title: s[1], status: !made && n > 2 ? 'locked' : undefined }))}
      actions={
        <>
          <UI.Button variant="secondary" disabled={i === 0} onClick={() => setI(i - 1)}>
            上一步
          </UI.Button>
          <UI.Button variant={blocked ? 'secondary' : 'primary'} disabled={blocked || i === 5} onClick={() => setI(i + 1)}>
            下一步
          </UI.Button>
        </>
      }
    >
      {blocked ? (
        <UI.Button variant="primary" icon="key" onClick={() => setMade(true)}>
          建立 passkey
        </UI.Button>
      ) : null}
    </UI.AuthLayout>
  );
}

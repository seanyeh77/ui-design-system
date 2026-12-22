import * as React from 'react';
import * as UI from '../../index';

export default { title: 'Pages/AuthLayout', component: UI.AuthLayout, parameters: { layout: 'fullscreen' } };

const STEPS = [
  { id: 'name', title: '名稱', text: '帳本的名稱會顯示在每一頁。' },
  { id: 'data', title: '資料位置', text: '選擇資料存放的資料夾。' },
  { id: 'key', title: '建立 passkey', text: '建立 passkey 後才能繼續，之後用它登入。' },
  { id: 'phrase', title: '備援密語', text: '把 12 個單字抄在安全的地方。' },
  { id: 'import', title: '匯入資料', text: '可以略過，之後在設定裡匯入。' },
  { id: 'done', title: '完成', text: '設定完成，可以開始使用。' },
];
function Wizard() {
  const [at, setAt] = React.useState(2);
  const [made, setMade] = React.useState(false);
  const blocked = at === 2 && !made;
  return (
    <UI.AuthLayout
      brand="示範帳本"
      title={STEPS[at].title}
      description={at === 2 && made ? 'passkey 已建立，可以繼續。' : STEPS[at].text}
      stepsLabel="設定進度"
      value={STEPS[at].id}
      steps={STEPS.map(({ id, title }, i) => ({ id, title, status: !made && i > 2 ? 'locked' : undefined }))}
      actions={
        <>
          <UI.Button variant="secondary" disabled={at === 0} onClick={() => setAt(at - 1)}>
            上一步
          </UI.Button>
          <UI.Button variant={blocked ? 'secondary' : 'primary'} disabled={blocked || at === 5} onClick={() => setAt(at + 1)}>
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
/** First-time setup: the steps on one line on a desktop, markers alone when they do not fit. */
export const SetupWizard = { render: () => <Wizard /> };
/** Without steps: one card. */
export const OneCard = {
  render: () => (
    <UI.AuthLayout brand="示範帳本" title="裝置已停用" description="這台裝置的登入已被撤銷，請用其他裝置重新核准。">
      <UI.Button variant="primary">重新登入</UI.Button>
    </UI.AuthLayout>
  ),
};

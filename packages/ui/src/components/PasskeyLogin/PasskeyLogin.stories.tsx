import * as UI from '../../index';
import Preview, { Demo } from './PasskeyLogin.preview';

export default { title: 'Pages/PasskeyLogin', component: UI.PasskeyLogin, parameters: { layout: 'fullscreen' } };

export const Default = { render: () => <Preview /> };

/** Unlock: action changes the title and the buttons. */
export const Unlock = { render: () => <Demo action="解鎖" description="閒置 15 分鐘，已自動鎖定。" /> };

/** A longer title, a word explained, a code of letters and digits, and a minor action under the buttons. */
export const Vault = {
  render: () => (
    <Demo
      action="解鎖"
      title="解鎖金庫"
      description={
        <>
          主機重新啟動後，
          <UI.Term text="存放各帳戶登入資料的加密檔案">金庫</UI.Term>
          需要解鎖才能同步。
        </>
      }
      codeLength={20}
      codeFormat="alphanumeric"
      codeDescription="在主機上執行 `app reset-login` 取得。"
    >
      <UI.Button variant="quiet">稍後</UI.Button>
    </Demo>
  ),
};

/** No onCode: the passkey button alone. */
export const PasskeyOnly = { render: () => <Demo onCode={undefined} /> };

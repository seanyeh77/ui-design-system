import * as UI from '../../index';
import Preview, { Demo } from './PasskeyLogin.preview';

export default { title: 'Pages/PasskeyLogin', component: UI.PasskeyLogin, parameters: { layout: 'fullscreen' } };

export const Default = { render: () => <Preview /> };

/** Unlock: action changes the title and the buttons. */
export const Unlock = { render: () => <Demo action="解鎖" description="閒置 15 分鐘，已自動鎖定。" /> };

/** No onCode: the passkey button alone. */
export const PasskeyOnly = { render: () => <Demo onCode={undefined} /> };

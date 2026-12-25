import * as UI from '../../index';
import Preview from './SignupCard.preview';

export default { title: 'Pages/SignupCard', component: UI.SignupCard };

export const Default = { render: () => <Preview /> };

export const EmailOnly = { render: () => <UI.SignupCard brand="專案中心" onSubmit={() => {}} links={[{ label: '已有帳號，前往登入', href: '#login' }]} /> };

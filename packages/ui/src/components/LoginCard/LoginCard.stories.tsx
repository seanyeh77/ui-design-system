import * as UI from '../../index';
import Preview from './LoginCard.preview';

export default { title: 'Pages/LoginCard', component: UI.LoginCard };

export const Default = { render: () => <Preview /> };

export const PasswordOnly = { render: () => <UI.LoginCard brand="專案中心" forgotHref="#" onSubmit={() => {}} /> };

export const Email = {
  render: () => (
    <UI.LoginCard
      brand="專案中心"
      description="登入後會加入「資料結構」。"
      accountType="email"
      forgotHref="#"
      onSubmit={() => {}}
      providers={[{ id: 'google', onClick: () => {} }]}
      links={[{ label: '註冊新帳號', href: '#signup' }]}
    />
  ),
};

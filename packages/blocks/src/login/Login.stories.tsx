import { Toaster } from '@seanyeh77/ui';
import { ForgotPassword } from './ForgotPassword';
import { Login } from './Login';
import { ResetPassword } from './ResetPassword';
import { Signup } from './Signup';

export default { title: 'Blocks/Login', component: Login, parameters: { layout: 'fullscreen' } };

export const Default = {
  args: {
    brand: '專案中心',
    forgotHref: '#',
    signIn: async (_account: string, password: string) => (password === 'demo' ? null : { password: '帳號或密碼不正確，請再試一次。' }),
    providers: [{ id: 'google', href: '#google' }],
    links: [{ label: '註冊新帳號', href: '#signup' }],
  },
};

export const SignupPage = {
  render: () => (
    <>
      <Signup
        brand="專案中心"
        signUp={async (v) => (v.email === 'taken@example.com' ? { email: '這個 Email 已經註冊，請直接登入。' } : null)}
        resend={async () => {}}
        loginHref="#login"
        providers={[{ id: 'google', href: '#google' }]}
      />
      <Toaster />
    </>
  ),
};

export const ForgotPasswordPage = {
  render: () => (
    <>
      <ForgotPassword brand="專案中心" sendLink={async () => {}} loginHref="#login" />
      <Toaster />
    </>
  ),
};

export const ResetPasswordPage = { render: () => <ResetPassword brand="專案中心" save={async () => null} loginHref="#login" /> };

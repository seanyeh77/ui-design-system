import * as UI from '../../index';
import Preview from './AuthLayout.preview';

export default { title: 'Pages/AuthLayout', component: UI.AuthLayout, parameters: { layout: 'fullscreen' } };

export const Default = { render: () => <Preview /> };

/** Without steps: one card. */
export const OneCard = {
  render: () => (
    <UI.AuthLayout brand="示範帳本" title="裝置已停用" description="這台裝置的登入已被撤銷，請用其他裝置重新核准。">
      <UI.Button variant="primary">重新登入</UI.Button>
    </UI.AuthLayout>
  ),
};

import * as UI from '../../index';
import Preview from './InlineCode.preview';

export default { title: 'Data/InlineCode', component: UI.InlineCode };

export const Default = { render: () => <Preview /> };

export const NameAndLocation = {
  render: () => (
    <p style={{ margin: 0, maxWidth: 640 }}>
      <UI.InlineCode look="name" href="#fn/_sync_as">
        VirtualRouter._sync_as
      </UI.InlineCode>{' '}
      <UI.InlineCode look="location" href="#harness/controller.py:540">
        harness/controller.py:540
      </UI.InlineCode>{' '}
      每 5 秒同步一次路由；環境變數 <UI.InlineCode>APP_SHM</UI.InlineCode> 決定共用記憶體的名稱。
    </p>
  ),
};

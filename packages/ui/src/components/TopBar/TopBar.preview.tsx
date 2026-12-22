import * as UI from '../../index';

export const dsCard = { group: 'Navigation', height: 80 };

export default function Preview() {
  return (
    <UI.TopBar title="叢集監控" onSearch={() => {}}>
      <UI.NotificationBell items={[]} />
      <UI.Menu icon="user" label="帳號" items={[{ label: '登出', icon: 'sign-out', onSelect: () => {} }]} />
    </UI.TopBar>
  );
}

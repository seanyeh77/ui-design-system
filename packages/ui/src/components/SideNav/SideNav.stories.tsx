import * as UI from '../../index';
import Preview from './SideNav.preview';

export default { title: 'Navigation/SideNav', component: UI.SideNav };

export const Default = { render: () => <Preview /> };

/** Without an account at the bottom. */
export const NoAccount = {
  render: () => (
    <div style={{ height: 400, display: 'flex' }}>
      <UI.SideNav
        value="home"
        onChange={() => {}}
        collapsed={false}
        onCollapsedChange={() => {}}
        brand={{ name: '專案中心', href: '#' }}
        sections={[
          {
            items: [
              { id: 'home', label: '首頁', icon: 'house' },
              { id: 'users', label: '成員', icon: 'users' },
            ],
          },
        ]}
      />
    </div>
  ),
};

import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Navigation', height: 620 };

export default function Preview() {
  const [val, setVal] = React.useState('home');
  const [col, setCol] = React.useState(false);
  return (
    <div style={{ height: 600, display: 'flex' }}>
      <UI.SideNav
        value={val}
        onChange={setVal}
        collapsed={col}
        onCollapsedChange={setCol}
        brand={{
          mark: <span style={{ display: 'block', width: 24, height: 24, borderRadius: 6, background: 'var(--accent)' }} />,
          name: '專案中心',
          href: '#',
        }}
        account={{ name: '王小明', role: '管理者', items: [{ label: '帳號' }, { label: '登出' }] }}
        sections={[
          {
            items: [
              { id: 'home', label: '首頁', icon: 'house' },
              {
                id: 'proj',
                label: '專案',
                icon: 'folder',
                children: [
                  { id: 'active', label: '進行中' },
                  { id: 'archived', label: '已封存' },
                ],
              },
              { id: 'users', label: '成員', icon: 'users' },
            ],
          },
          {
            items: [
              { id: 'report', label: '報表', icon: 'chart-column' },
              { id: 'usage', label: '用量', icon: 'gauge' },
            ],
          },
          { title: '管理', items: [{ id: 'settings', label: '設定', icon: 'sliders-horizontal' }] },
        ]}
      />
    </div>
  );
}

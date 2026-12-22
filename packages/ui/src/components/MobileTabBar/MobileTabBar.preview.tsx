import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Navigation', height: 100 };

export default function Preview() {
  const [val, setVal] = React.useState('proj');
  return (
    <div style={{ maxWidth: 390 }}>
      <UI.MobileTabBar
        value={val}
        onChange={setVal}
        items={[
          { id: 'home', label: '首頁', icon: 'house' },
          { id: 'proj', label: '專案', icon: 'folder' },
          { id: 'report', label: '報表', icon: 'chart-column' },
          { id: 'settings', label: '設定', icon: 'sliders-horizontal' },
        ]}
      />
    </div>
  );
}

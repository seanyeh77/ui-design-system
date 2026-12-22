import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Forms', height: 120 };

export default function Preview() {
  const [v, setV] = React.useState('設計');
  return (
    <div style={{ padding: 20, maxWidth: 360 }}>
      <UI.SearchField value={v} onChange={setV} placeholder="搜尋專案" />
    </div>
  );
}

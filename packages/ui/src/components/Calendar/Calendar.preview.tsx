import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Forms', height: 400 };

export default function Preview() {
  const [v, setV] = React.useState(new Date(2026, 10, 14));
  return (
    <div style={{ padding: '20px 0' }}>
      <UI.Calendar month={v} onPick={setV} dayState={(d) => ({ selected: d.toDateString() === v.toDateString() })} />
    </div>
  );
}

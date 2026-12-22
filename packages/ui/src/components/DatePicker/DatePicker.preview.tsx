import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Forms', height: 460 };

export default function Preview() {
  const [v, setV] = React.useState<Date | null>(new Date(2026, 10, 14));
  return (
    <div style={{ padding: 20, minHeight: 420 }}>
      <UI.DatePicker label="截止日期" value={v} onChange={setV} />
    </div>
  );
}

import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Forms', height: 420 };

export default function Preview() {
  const [c, setC] = React.useState('');
  const [n, setN] = React.useState('');
  const [d, setD] = React.useState<Date | null>(null);
  return (
    <div style={{ padding: 20 }}>
      <UI.FormGrid>
        <UI.TextField label="名稱" required placeholder="輸入名稱" />
        <UI.TextField label="Email" type="email" placeholder="name@example.com" />
        <UI.Select
          label="頻率"
          value={c}
          onChange={setC}
          options={[
            { value: 'day', label: '每天' },
            { value: 'week', label: '每週' },
          ]}
        />
        <UI.TextField label="電話" placeholder="0912 345 678" />
        <UI.DatePicker label="開始日期" value={d} onChange={setD} />
        <UI.TextArea className="is-full" label="備註" value={n} onChange={setN} />
      </UI.FormGrid>
    </div>
  );
}

import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Forms', height: 640 };

export default function Preview() {
  const [c, setC] = React.useState('');
  const [n, setN] = React.useState('');
  const [from, setFrom] = React.useState<Date | null>(null);
  const [to, setTo] = React.useState<Date | null>(null);
  return (
    <div style={{ padding: 20 }}>
      <UI.FormGrid
        actions={
          <>
            <UI.Button>取消</UI.Button>
            <UI.Button variant="primary">儲存</UI.Button>
          </>
        }
      >
        <UI.TextField label="名稱" required placeholder="輸入名稱" />
        <UI.TextField label="Email" type="email" placeholder="name@example.com" />
        <UI.FormRow>
          <UI.DatePicker label="開始日期" value={from} onChange={setFrom} />
          <UI.DatePicker label="結束日期" value={to} onChange={setTo} />
        </UI.FormRow>
        <UI.Select
          label="頻率"
          value={c}
          onChange={setC}
          options={[
            { value: 'day', label: '每天' },
            { value: 'week', label: '每週' },
          ]}
        />
        <UI.TextArea label="備註" value={n} onChange={setN} />
      </UI.FormGrid>
    </div>
  );
}

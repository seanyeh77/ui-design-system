import * as UI from '../../index';

export const dsCard = { group: 'Forms', height: 200 };

export default function Preview() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20, padding: 20 }}>
      <UI.TextField label="名稱" placeholder="輸入名稱" hint="說明文字放在欄位下方" />
      <UI.TextField label="Email" type="email" defaultValue="name@" hint="例如 name@example.com" error="格式不正確" />
      <UI.TextField label="帳號" defaultValue="demo-user" disabled />
      <UI.TextField label="月預算" prefix="NT$" inputMode="numeric" defaultValue="12,000" />
      <UI.TextField label="儲存空間" unit="GB" inputMode="numeric" defaultValue="120" />
      <UI.TextField
        label="使用時間上限"
        unit="分"
        inputMode="numeric"
        defaultValue="60"
        options={[{ value: '30' }, { value: '60', label: '60 分（1 小時）' }, { value: '120', label: '120 分（2 小時）' }]}
      />
      <UI.TextField label="子網域" suffix=".example.com" defaultValue="docs" />
    </div>
  );
}

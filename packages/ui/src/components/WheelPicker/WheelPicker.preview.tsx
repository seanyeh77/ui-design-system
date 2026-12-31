import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Forms', height: 320 };

export const plans = [
  { value: 'xs', label: '最小', detail: '1 核心、2 GB' },
  { value: 's', label: '小' },
  { value: 'm', label: '標準', detail: '4 核心、16 GB，多數服務用這個' },
  { value: 'l', label: '大' },
  { value: 'gpu', label: 'GPU', detail: '8 核心、64 GB，加一張 24 GB 顯示卡，排隊時間較長' },
  { value: 'xl', label: '最大' },
];
const hours = Array.from({ length: 24 }, (_, i) => ({ value: String(i), label: String(i).padStart(2, '0') + ' 時' }));

export default function Preview() {
  const [plan, setPlan] = React.useState('m');
  const [hour, setHour] = React.useState('9');
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 220px) 112px', gap: 16, padding: 20 }}>
      <UI.WheelPicker label="機器大小" value={plan} onChange={setPlan} options={plans} hint="變更後會重新啟動。" />
      <UI.WheelPicker label="開始時間" value={hour} onChange={setHour} options={hours} />
    </div>
  );
}

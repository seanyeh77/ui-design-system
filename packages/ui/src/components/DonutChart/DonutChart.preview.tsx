import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Data', height: 420 };

const SPEND = [
  { label: '居住', value: 18000 },
  { label: '餐飲', value: 12800 },
  { label: '購物', value: 5400 },
  { label: '交通', value: 3200 },
  { label: '教育', value: 3000 },
  { label: '娛樂', value: 2600 },
  { label: '保險', value: 2000 },
  { label: '醫療', value: 1200 },
];

export default function Preview() {
  const [sel, setSel] = React.useState<string | null>('居住');
  return (
    <div style={{ padding: 20, maxWidth: 720 }}>
      <UI.Card title="本月支出">
        <UI.DonutChart label="本月支出" centerLabel="本月支出" currency="TWD" data={SPEND} value={sel} onChange={setSel} />
      </UI.Card>
    </div>
  );
}

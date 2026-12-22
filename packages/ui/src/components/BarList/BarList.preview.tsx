import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Data', height: 440 };

const SPEND = [
  { label: '餐飲', value: 18420 },
  { label: '居家', value: 12900 },
  { label: '交通', value: 6350 },
  { label: '購物', value: 5120 },
  { label: '醫療保健', value: 2980 },
  { label: '娛樂', value: 1840 },
  { label: '其他', value: 140 },
];

export default function Preview() {
  const [sel, setSel] = React.useState<string | null>('餐飲');
  return (
    <div style={{ padding: 20, maxWidth: 520 }}>
      <UI.Card title="支出分類">
        <UI.BarList label="本月支出分類" currency="TWD" colors="category" items={SPEND} value={sel} onChange={setSel} />
      </UI.Card>
    </div>
  );
}

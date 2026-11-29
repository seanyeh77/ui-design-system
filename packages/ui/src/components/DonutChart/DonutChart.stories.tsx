import * as React from 'react';
import * as UI from '../../index';

export default { title: 'Data/DonutChart', component: UI.DonutChart };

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

/** Eight categories: the first six and 「其他」. Pick a slice or a legend row to drill down. */
export const Spending = {
  render: function Render() {
    const [sel, setSel] = React.useState<string | null>(null);
    return <UI.DonutChart label="本月支出" centerLabel="本月支出" currency="TWD" data={SPEND} value={sel} onChange={setSel} />;
  },
};

import * as React from 'react';
import * as UI from '../../index';

export default { title: 'Data/BarList', component: UI.BarList };

const SPEND = [
  { label: '餐飲', value: 18420 },
  { label: '居家', value: 12900 },
  { label: '交通', value: 6350 },
  { label: '購物', value: 5120 },
  { label: '醫療保健', value: 2980 },
  { label: '娛樂', value: 1840 },
  { label: '其他', value: 140 },
];

/** Spending by category, in the donut's colors; a click picks a category. */
export const Default = {
  render: function Default() {
    const [sel, setSel] = React.useState<string | null>(null);
    return (
      <div style={{ padding: 20, maxWidth: 480 }}>
        <UI.Card title="支出分類">
          <UI.BarList label="本月支出分類" currency="TWD" colors="category" items={SPEND} value={sel} onChange={setSel} />
        </UI.Card>
      </div>
    );
  },
};

/** Merchants: no fixed colors, so every bar is chart-1; the share is of all spending (total). */
export const Merchants = {
  render: () => (
    <div style={{ padding: 20, maxWidth: 480 }}>
      <UI.Card title="商家排行">
        <UI.BarList
          label="本月商家排行"
          currency="TWD"
          total={47750}
          items={[
            { label: '全聯福利中心', value: 8420 },
            { label: 'Uber Eats', value: 5310 },
            { label: '台灣大車隊', value: 2860 },
            { label: '誠品書店', value: 1290 },
          ]}
        />
      </UI.Card>
    </div>
  ),
};

import * as React from 'react';
import * as UI from '../../index';
import Preview from './BarChart.preview';

export default { title: 'Data/BarChart', component: UI.BarChart };

export const Default = { render: () => <Preview /> };

const MONTHS = ['7 月', '8 月', '9 月', '10 月', '11 月'];

/** Each month's spending stacked by category. */
export const Stacked = {
  render: () => (
    <div style={{ padding: '20px 20px 20px 8px', maxWidth: 640 }}>
      <UI.BarChart
        label="每月各分類支出"
        unit="元"
        format="compact"
        stacked
        labels={MONTHS}
        series={[
          { name: '居住', values: [18000, 18000, 18000, 18000, 18000] },
          { name: '餐飲', values: [12000, 13500, 11800, 14200, 12800] },
          { name: '購物', values: [6000, 9500, 4200, 15800, 7400] },
        ]}
      />
    </div>
  ),
};

/** Money with a 萬 axis: the tooltip keeps NT$ 191,400. A click (or Enter) opens that month; the legend hides a series. */
export const Selectable = {
  render: function Selectable() {
    const [picked, setPicked] = React.useState('');
    return (
      <div style={{ padding: '20px 20px 20px 8px', maxWidth: 640 }}>
        <UI.BarChart
          label="每月收支"
          format="compact"
          currency="TWD"
          labels={MONTHS}
          series={[
            { name: '收入', values: [191400, 205000, 188000, 196500, 210300] },
            { name: '支出', values: [152300, 171000, 160500, 183200, 158900] },
          ]}
          onSelect={(label, series) => setPicked(`${label}${series ? ' ' + series : ''}`)}
        />
        <p>{picked ? `開啟：${picked}` : '點一個月份'}</p>
      </div>
    );
  },
};

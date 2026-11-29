import * as React from 'react';
import * as UI from '../../index';

export default { title: 'Data/BarChart', component: UI.BarChart };

const V = [12, 18, 15, 22, 26, 24, 31, 29, 35, 33, 38, 42];
function D() {
  return (
    <div style={{ padding: '20px 20px 20px 8px', maxWidth: 560 }}>
      <UI.BarChart
        label="每月新增專案"
        unit="個"
        data={V.map((v, i) => {
          return { label: i + 1 + ' 月', short: String(i + 1), value: v };
        })}
      />
    </div>
  );
}
export const Default = { render: () => <D /> };

const MONTHS = ['7 月', '8 月', '9 月', '10 月', '11 月'];

/** Income and spending side by side, with the month's balance as a line (negative in October). */
export const Grouped = {
  render: () => (
    <div style={{ padding: '20px 20px 20px 8px', maxWidth: 640 }}>
      <UI.BarChart
        label="每月收支"
        unit="元"
        format="compact"
        labels={MONTHS}
        series={[
          { name: '收入', values: [52000, 54000, 53000, 51000, 56000] },
          { name: '支出', values: [41000, 48000, 39000, 58000, 44000] },
        ]}
        line={{ name: '結餘', values: [11000, 6000, 14000, -7000, 12000] }}
      />
    </div>
  ),
};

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

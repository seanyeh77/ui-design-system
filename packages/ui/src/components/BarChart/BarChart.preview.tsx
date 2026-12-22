import * as UI from '../../index';

export const dsCard = { group: 'Data', height: 280 };

const V = [12, 18, 15, 22, 26, 24, 31, 29, 35, 33, 38, 42];

export default function Preview() {
  return (
    <div style={{ display: 'grid', gap: 32, padding: '20px 20px 20px 8px', maxWidth: 560 }}>
      <UI.BarChart label="每月新增專案" unit="個" data={V.map((v, i) => ({ label: i + 1 + ' 月', short: String(i + 1), value: v }))} />
      <UI.BarChart
        label="每月收支"
        unit="元"
        format="compact"
        labels={['7 月', '8 月', '9 月', '10 月', '11 月']}
        series={[
          { name: '收入', values: [52000, 54000, 53000, 51000, 56000] },
          { name: '支出', values: [41000, 48000, 39000, 58000, 44000] },
        ]}
        line={{ name: '結餘', values: [11000, 6000, 14000, -7000, 12000] }}
      />
    </div>
  );
}

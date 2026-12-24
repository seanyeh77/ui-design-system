import * as UI from '../../index';

export const dsCard = { group: 'Data', height: 620 };

const HOLDINGS = [
  { label: '台股', value: 420000, change: 1.8 },
  { label: '美股', value: 310000, change: 2.4 },
  { label: '債券', value: 160000, change: -0.3 },
  { label: '現金', value: 120000, change: 0 },
  { label: '黃金', value: 60000, change: 0.9 },
  { label: '日股', value: 45000, change: -1.2 },
  { label: '不動產', value: 30000, change: 0.4 },
];

export default function Preview() {
  return (
    <div style={{ padding: 20, maxWidth: 720, display: 'grid', gap: 16 }}>
      <UI.Card title="資產配置">
        <UI.DonutChart label="資產配置" centerLabel="總資產" currency="TWD" data={HOLDINGS} />
      </UI.Card>
      <UI.DataTable
        label="持有明細"
        rows={HOLDINGS}
        columns={[
          {
            key: 'label',
            label: '資產',
            render: (r) => (
              <>
                <UI.ChartSwatch data={HOLDINGS} label={r.label} />
                {r.label}
              </>
            ),
          },
          { key: 'value', label: '市值', numeric: true, render: (r) => UI.format.money(r.value, { currency: 'TWD' }) },
          { key: 'change', label: '本月漲跌', numeric: true, render: (r) => UI.format.percent(r.change, 1) },
        ]}
      />
    </div>
  );
}

import * as UI from '../../index';

export const dsCard = { group: 'Text', height: 360 };

const ROWS = [
  { id: 'a', name: '買進 元大台灣50', date: '2026/11/04（三）', code: '0050', qty: 120, amount: -23562 },
  { id: 'b', name: '賣出 國泰永續高股息', date: '2026/11/02（一）', code: '00878', qty: 1200, amount: 26892 },
];

export default function Preview() {
  return (
    <div style={{ padding: 20, maxWidth: 760 }}>
      <UI.Card title="交易紀錄" padding={false}>
        <UI.DataTable
          label="交易紀錄"
          urlSync={false}
          search={false}
          rows={ROWS}
          columns={[
            {
              key: 'name',
              label: '交易',
              phoneSecondary: (r) => <UI.InfoLine items={[r.date, r.code, UI.format.number(r.qty) + ' 股']} />,
            },
            { key: 'date', label: '日期', mobile: 'hide' },
            { key: 'code', label: '代號', mobile: 'hide' },
            { key: 'qty', label: '股數', numeric: true, unit: '股', mobile: 'hide' },
            { key: 'amount', label: '金額', format: 'money', sign: 'money' },
          ]}
        />
      </UI.Card>
    </div>
  );
}

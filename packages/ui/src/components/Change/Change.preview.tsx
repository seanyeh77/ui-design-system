import * as UI from '../../index';

export const dsCard = { group: 'Data', height: 420 };

const STOCKS = [
  { id: '0050', name: '0050 元大台灣50', price: 196.35, chg: 1.85 },
  { id: '2330', name: '2330 台積電', price: 1085, chg: -15 },
  { id: '00878', name: '00878 國泰永續高股息', price: 22.41, chg: 0.06 },
  { id: '2412', name: '2412 中華電', price: 126.5, chg: 0 },
];
const TX = [
  { id: 't1', name: '薪資', amount: 52000 },
  { id: 't2', name: '房租', amount: -18000 },
  { id: 't3', name: '超市', amount: -2340 },
  { id: 't4', name: '股利', amount: 1860 },
];

export default function Preview() {
  return (
    <div style={{ padding: 20 }}>
      <UI.Grid columns={2}>
        <UI.Card title="自選股" padding={false}>
          <UI.DataTable
            label="自選股"
            urlSync={false}
            search={false}
            rows={STOCKS}
            columns={[
              { key: 'name', label: '名稱' },
              { key: 'price', label: '成交', numeric: true, decimals: 2 },
              { key: 'chg', label: '漲跌', numeric: true, decimals: 2, sign: 'market' },
            ]}
          />
        </UI.Card>
        <UI.Card title="本月收支" padding={false}>
          <UI.DataTable
            label="本月收支"
            urlSync={false}
            search={false}
            rows={TX}
            columns={[
              { key: 'name', label: '項目' },
              { key: 'amount', label: '金額', format: 'money', sign: 'money' },
            ]}
          />
        </UI.Card>
      </UI.Grid>
    </div>
  );
}

import * as React from 'react';
import * as UI from '../../index';

export default { title: 'Data/KpiCard', component: UI.KpiCard };

function D() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 16, padding: 20 }}>
      <UI.KpiCard label="營收" value={12840000} format="money" delta={12.4} spark={[8, 9, 8, 10, 11, 10, 12, 13, 12, 14, 15, 14, 16, 17]} />
      <UI.KpiCard label="平均回應時間" value={182} unit="ms" delta={-8.3} direction="down" spark={[22, 21, 23, 20, 21, 19, 20, 19, 18, 19, 18, 17, 18, 17]} />
      <UI.KpiCard
        label="錯誤率"
        value={0.42}
        decimals={2}
        unit="%"
        delta={0.06}
        deltaUnit="pt"
        direction="down"
        spark={[3, 3, 4, 3, 3, 4, 3, 4, 4, 3, 4, 5, 4, 5]}
      />
    </div>
  );
}
export const Default = { render: () => <D /> };

export const Hero = {
  render: () => (
    <div style={{ padding: 20 }}>
      <UI.Grid columns={4}>
        <UI.KpiCard
          size="hero"
          label="本月營收"
          value={1284000}
          format="money"
          delta={8.2}
          spark={[82, 86, 84, 91, 95, 93, 99, 104, 101, 108, 112, 110, 118, 128]}
        />
        <UI.KpiCard label="訂單" value={318} unit="筆" delta={3.1} />
        <UI.KpiCard label="退貨率" value={1.8} unit="%" delta={-0.3} deltaUnit="pt" direction="down" />
      </UI.Grid>
    </div>
  ),
};

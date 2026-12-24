import * as UI from '../../index';

export const dsCard = { group: 'Data', height: 780 };

export default function Preview() {
  // Page and Grid space the cards: block-gap between rows, as on any page.
  return (
    <div style={{ padding: 20 }}>
      <UI.Page>
        {/* size="hero": the one most important number, two columns wide, spark as an area chart. */}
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
        <UI.Grid columns={3}>
          <UI.KpiCard label="營收" value={12840000} format="money" delta={12.4} spark={[8, 9, 8, 10, 11, 10, 12, 13, 12, 14, 15, 14, 16, 17]} />
          <UI.KpiCard
            label="平均回應時間"
            value={182}
            unit="ms"
            delta={-8.3}
            direction="down"
            spark={[22, 21, 23, 20, 21, 19, 20, 19, 18, 19, 18, 17, 18, 17]}
          />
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
        </UI.Grid>
        {/* sign: a gain or a loss, with its + or − and the market colors; the rate under it the same way. */}
        <UI.Grid columns={2}>
          <UI.KpiCard label="成本" value={695000} format="money" compact={false} />
          <UI.KpiCard label="未實現損益" value={41000} format="money" compact={false} sign="market" delta={5.9} compareLabel="報酬率" />
        </UI.Grid>
        {/* size="compact" for a top bar: the verdict shows only when it is not success. */}
        <UI.Grid columns={3}>
          <UI.KpiCard
            size="compact"
            label="預測誤差"
            value={0.4}
            decimals={1}
            unit="°C"
            verdict={{ tone: 'success', text: '預測準確' }}
            target="目標 0.5 °C 以下（示意）"
          />
          <UI.KpiCard
            size="compact"
            label="近 1 小時誤差"
            value={0.9}
            decimals={1}
            unit="°C"
            verdict={{ tone: 'warning', text: '偏差變大' }}
            target="目標 0.5 °C 以下（示意）"
          />
          <UI.KpiCard size="compact" label="距上次校正" value={21} unit="天" verdict={{ tone: 'danger', text: '需要校正' }} target="每 14 天校正一次" />
        </UI.Grid>
      </UI.Page>
    </div>
  );
}

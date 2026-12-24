import * as UI from '../../index';
import Preview from './KpiCard.preview';

export default { title: 'Data/KpiCard', component: UI.KpiCard };

export const Default = { render: () => <Preview /> };

/** good overrides the direction: a shorter response time is an improvement though the number fell. */
export const Good = { render: () => <UI.KpiCard label="平均回應時間" value={184} unit="ms" delta={-12.5} good /> };

/** sign: a loss, no change, abbreviated; an amount in or out. */
export const Sign = {
  render: () => (
    <div style={{ display: 'flex', gap: 16 }}>
      <UI.KpiCard label="未實現損益" value={-1284000} format="money" sign="market" delta={-3.2} compareLabel="報酬率" />
      <UI.KpiCard label="今日損益" value={0} format="money" sign="market" delta={0} compareLabel="報酬率" />
      <UI.KpiCard label="本月結餘" value={22700} format="money" compact={false} sign="money" />
    </div>
  ),
};

/** onClick: the whole card opens the details. */
export const Clickable = {
  render: () => (
    <div style={{ display: 'flex', gap: 16 }}>
      <UI.KpiCard label="平均溫度" value={24.3} decimals={1} unit="°C" onClick={() => {}} actionLabel="查看平均溫度的詳細分析" />
      <UI.KpiCard size="compact" label="預測誤差" value={0.4} decimals={1} unit="°C" target="目標 0.5 °C 以下" onClick={() => {}} />
    </div>
  ),
};

/** No value: 「-」 without unit and change; the target and the click stay. */
export const Missing = {
  render: () => (
    <div style={{ display: 'flex', gap: 16 }}>
      <UI.KpiCard label="平均溫度" value={null} decimals={1} unit="°C" delta={2} />
      <UI.KpiCard size="compact" label="預測誤差" value={null} decimals={1} unit="°C" target="目標 0.5 °C 以下" onClick={() => {}} />
    </div>
  ),
};

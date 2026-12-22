import * as UI from '../../index';
import Preview from './KpiCard.preview';

export default { title: 'Data/KpiCard', component: UI.KpiCard };

export const Default = { render: () => <Preview /> };

/** good overrides the direction: a shorter response time is an improvement though the number fell. */
export const Good = { render: () => <UI.KpiCard label="平均回應時間" value={184} unit="ms" delta={-12.5} good /> };

import * as UI from '../../index';
import Preview from './Tag.preview';

export default { title: 'Data/Tag', component: UI.Tag };

export const Default = { render: () => <Preview /> };

export const Source = {
  render: () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 20, fontWeight: 700 }}>
      機房監控
      <UI.Tag icon="info">示範資料</UI.Tag>
      <span style={{ fontSize: 16, fontWeight: 400 }}>
        25.8 °C{' '}
        <UI.Tag icon="trend-up" tone="info">
          預測
        </UI.Tag>
      </span>
    </div>
  ),
};

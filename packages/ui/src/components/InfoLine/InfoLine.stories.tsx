import * as UI from '../../index';
import Preview from './InfoLine.preview';

export default { title: 'Text/InfoLine', component: UI.InfoLine };

export const Default = { render: () => <Preview /> };

/** Short facts joined by 「 · 」; parts never break inside. */
export const Wrapping = {
  render: () => (
    <div style={{ display: 'grid', gap: 8, maxWidth: 220 }}>
      <UI.InfoLine items={['2026/11/04（三）', '0050', '120 股']} />
      <UI.InfoLine items={['國泰永續高股息', '00878', '1,200 股', '定期定額']} />
    </div>
  ),
};

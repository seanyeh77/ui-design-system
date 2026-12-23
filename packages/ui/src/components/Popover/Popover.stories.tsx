import * as UI from '../../index';
import Preview from './Popover.preview';

export default { title: 'Overlays/Popover', component: UI.Popover };

export const Default = { render: () => <Preview /> };

/** iconOnly: the icon alone, at both sizes, and with a count. */
export const IconOnly = {
  render: () => (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <UI.Popover label="說明" icon="info" iconOnly>
        資料每 5 分鐘更新一次。
      </UI.Popover>
      <UI.Popover label="說明（小）" icon="info" iconOnly size="small">
        資料每 5 分鐘更新一次。
      </UI.Popover>
      <UI.Popover label="篩選" icon="funnel" iconOnly size="small" count={2} unit="個條件">
        兩個條件
      </UI.Popover>
    </div>
  ),
};

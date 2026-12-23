import * as UI from '../../index';
import Preview from './Button.preview';

export default { title: 'Actions/Button', component: UI.Button };

export const Default = { render: () => <Preview /> };

/** size="small": 32 px, as high as a quiet IconButton. */
export const Small = {
  render: () => (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <UI.Button size="small" variant="primary">
        套用
      </UI.Button>
      <UI.Button size="small" icon="download-simple">
        匯出
      </UI.Button>
      <UI.Button size="small" variant="quiet">
        重設
      </UI.Button>
      <UI.IconButton variant="quiet" icon="dots-three" label="更多" />
    </div>
  ),
};

import * as UI from '../../index';

export const dsCard = { group: 'Actions', height: 260 };

export default function Preview() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <UI.ActionBar actions={[{ label: '追流程', primary: true }, { label: '看影響' }, { label: '展開 macro' }]} />
      <div style={{ width: '100%', maxWidth: 360 }}>
        <UI.ActionBar actions={[{ label: '追流程', primary: true }, { label: '看影響' }, { label: '展開 macro' }]} />
      </div>
    </div>
  );
}

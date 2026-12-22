import * as UI from '../../index';

export const dsCard = { group: 'Overlays', height: 140 };

export default function Preview() {
  return (
    <div style={{ display: 'flex', gap: 8, padding: '48px 20px 20px' }}>
      <UI.IconButton label="重新整理" icon="refresh-cw" />
      <UI.IconButton label="匯出" icon="download" />
      <UI.Tooltip label="只有管理員可以封存">
        <UI.Button variant="secondary">封存</UI.Button>
      </UI.Tooltip>
    </div>
  );
}

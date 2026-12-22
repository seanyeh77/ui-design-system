import * as UI from '../../index';

export const dsCard = { group: 'Data', height: 140 };

export default function Preview() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 20 }}>
      <UI.ProgressRing value={72} label="本月目標達成率" />
      <div>
        <div style={{ fontWeight: 600 }}>本月目標達成率</div>
        <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>72 / 100 個專案</div>
      </div>
    </div>
  );
}

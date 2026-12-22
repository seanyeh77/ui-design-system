import * as UI from '../../index';

export const dsCard = { group: 'Data', height: 200 };

export default function Preview() {
  return (
    <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <span style={{ color: 'var(--warning-text)' }}>
        <UI.StatusGlyph kind="warning" />
        注意
      </span>
      <span style={{ color: 'var(--market-up)' }}>
        <UI.StatusGlyph kind="up" /> +1.85 %
      </span>
      <span style={{ color: 'var(--market-down)' }}>
        <UI.StatusGlyph kind="down" /> −0.42 %
      </span>
      <span style={{ color: 'var(--success-text)' }}>
        完成 <UI.StatusGlyph kind="done" />
      </span>
    </div>
  );
}

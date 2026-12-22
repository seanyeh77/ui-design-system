import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Data', height: 320 };

const card = { padding: '16px 20px', borderRadius: 'var(--radius-lg)', background: 'var(--surface)', boxShadow: 'var(--shadow-card)', maxWidth: 420 };

export default function Preview() {
  const [v, setV] = React.useState(28.1);
  return (
    <div style={{ padding: 20, display: 'grid', gap: 16 }}>
      <div style={card}>
        <UI.Meter label="A 區進氣溫度" value={24.6} min={20} max={32} warn={27} limit={29} unit="°C" decimals={1} />
        <UI.Meter label="B 區進氣溫度" value={v} min={20} max={32} warn={27} limit={29} unit="°C" decimals={1} />
        <UI.Meter label="UPS 負載" value={92} min={0} max={100} warn={80} limit={90} unit="%" />
      </div>
      <div>
        <UI.Button onClick={() => setV(v >= 29 ? 24.2 : +(v + 0.6).toFixed(1))}>調整 B 區溫度</UI.Button>
      </div>
    </div>
  );
}

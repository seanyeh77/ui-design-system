import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Monitoring', height: 340 };

const card = { padding: '16px 20px', borderRadius: 'var(--radius-lg)', background: 'var(--surface)', boxShadow: 'var(--shadow-card)' };
export const ZONES: UI.Zone[] = [
  { id: 'a', name: 'A 區', value: 23.1, unit: '°C', detail: '進氣 21.8 °C' },
  { id: 'b', name: 'B 區', value: 28.4, unit: '°C', tone: 'warning', state: '注意', detail: '進氣 26.1 °C' },
  { id: 'c', name: 'C 區', value: 24.6, unit: '°C', detail: '進氣 22.9 °C' },
  { id: 'd', name: 'D 區', value: 25.8, unit: '°C', forecast: true, detail: '下一回合' },
  { id: 'e', name: 'E 區', value: 21.9, unit: '°C', detail: '進氣 20.7 °C' },
  { id: 'f', name: 'F 區', value: 29.6, unit: '°C', tone: 'danger', state: '超過上限', detail: '進氣 27.9 °C' },
  { id: 'g', name: 'G 區', value: 26.2, unit: '°C', detail: '進氣 24.4 °C' },
  { id: 'h', name: 'H 區', value: null },
];

export default function Preview() {
  const [sel, setSel] = React.useState('b');
  return (
    <div style={{ padding: 20, maxWidth: 880 }}>
      <div style={card}>
        <UI.ZoneMap label="設施分區" zones={ZONES} min={20} max={30} value={sel} onChange={setSel} />
      </div>
    </div>
  );
}

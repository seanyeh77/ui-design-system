import * as UI from '../../index';

export const dsCard = { group: 'Monitoring', height: 300 };

const CLASSES = [
  { value: 'ai', label: 'AI 最佳化' },
  { value: 'mix', label: '混合' },
  { value: 'pid', label: 'PID' },
  { value: 'manual', label: '人工' },
];
const T: string[] = [];
for (let k = 0; k <= 24; k++) {
  const m = 13 * 60 + k * 10;
  T.push(String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'));
}
const card = {
  padding: '16px 20px',
  borderRadius: 'var(--radius-lg)',
  background: 'var(--surface)',
  boxShadow: 'var(--shadow-card)',
  display: 'grid',
  gap: 8,
};

export default function Preview() {
  return (
    <div style={{ padding: 20, display: 'grid', gap: 20, maxWidth: 640 }}>
      <div style={card}>
        <b>近 4 小時採用的策略</b>
        <UI.StatusBand
          label="採用的策略"
          count={24}
          times={T}
          classes={CLASSES}
          segments={[
            { from: 0, to: 6, value: 'ai' },
            { from: 6, to: 10, value: 'mix' },
            { from: 10, to: 14, value: 'pid' },
            { from: 14, to: 16, value: 'manual' },
            { from: 16, to: 24, value: 'ai' },
          ]}
        />
      </div>
      <div style={card}>
        <b>尚未開始的時段</b>
        <UI.StatusBand label="採用的策略" count={24} times={T} classes={CLASSES} segments={[]} />
      </div>
    </div>
  );
}

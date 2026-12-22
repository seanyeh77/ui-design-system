import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Foundations', height: 520 };

function cell(token: string, label: string, extra: { forecast?: boolean; warn?: boolean; note?: string } = {}) {
  return (
    <div
      key={token + label}
      className={extra.forecast ? 'ui-forecast' : undefined}
      style={{
        background: 'var(--' + token + ')',
        color: UI.textOn(token),
        minHeight: 56,
        borderRadius: 6,
        padding: '6px 8px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        fontVariantNumeric: 'tabular-nums',
        fontSize: 13,
        fontWeight: 600,
        boxShadow: extra.warn ? 'inset 0 0 0 4px var(--warning)' : undefined,
      }}
    >
      <span style={{ whiteSpace: 'nowrap' }}>{label}</span>
      <span style={{ fontFamily: extra.note ? undefined : 'var(--font-mono)', fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap' }}>
        {extra.note || token}
      </span>
    </div>
  );
}

function row(n: number, kids: React.ReactNode, min = 96) {
  // n columns while they fit; on a phone the cells wrap instead of squeezing.
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(max(' + Math.round(10000 / n) / 100 + '% - 4px, ' + min + 'px), 1fr))',
        gap: 4,
      }}
    >
      {kids}
    </div>
  );
}

export default function Preview() {
  // textOn() reads the theme's values: draw again when the theme changes.
  const [, setT] = React.useState(0);
  React.useEffect(() => {
    const o = new MutationObserver(() => setT((x) => x + 1));
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => o.disconnect();
  }, []);
  const heat = [1, 2, 3, 4, 5, 6, 7].map((n) => cell('heat-' + n, UI.format.number(20 + ((n - 1) * 10) / 6, 1) + ' °C'));
  const div = [
    ['diverge-neg-strong', '−3 °C'],
    ['diverge-neg', '−1.5 °C'],
    ['diverge-zero', '0 °C'],
    ['diverge-pos', '+1.5 °C'],
    ['diverge-pos-strong', '+3 °C'],
  ].map((x) => cell(x[0], x[1]));
  const chart = ['實際', '預測', '基準', '人工'].map((l, i) => cell('chart-' + (i + 1), l));
  const zones = [
    cell(UI.heatToken(22.8, 20, 30), '22.8 °C', { note: 'A 區 正常' }),
    cell(UI.heatToken(28.9, 20, 30), '28.9 °C', { note: 'B 區接近上限', warn: true }),
    cell(UI.heatToken(25.8, 20, 30), '25.8 °C', { note: 'C 區 預測', forecast: true }),
    <div
      key="empty"
      style={{
        minHeight: 56,
        borderRadius: 6,
        border: '1px dashed var(--line-strong)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 13,
        color: 'var(--ink-muted)',
      }}
    >
      D 區 沒有資料
    </div>,
  ];
  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 760 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <b>設施監控</b>
        <UI.Tag icon="info">示範資料</UI.Tag>
        <span style={{ flex: 1 }} />
        <UI.Tag icon="trend-up" tone="info">
          預測
        </UI.Tag>
      </div>
      {row(7, heat)}
      {row(5, div, 136)}
      {row(4, chart)}
      {row(4, zones, 136)}
    </div>
  );
}

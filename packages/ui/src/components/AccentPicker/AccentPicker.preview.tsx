import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Appearance', height: 360 };

export default function Preview() {
  const [v, setV] = React.useState('#2457d6');
  const [t, setT] = React.useState('a');
  // Applied to the page (not stored), so the samples below show accent-text for the chosen color.
  React.useEffect(() => {
    UI.setAccent(v, true);
  }, [v]);
  return (
    <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <UI.AccentPicker value={v} onChange={setV} />
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <span style={{ width: 16, height: 16, borderRadius: 4, background: v }} />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>{v}</span>
      </div>
      {/* Text in the accent: a selected tab, links, a status; the button and the bar keep the accent itself. */}
      <UI.Tabs
        label="範例分頁"
        value={t}
        onChange={setT}
        items={[
          { id: 'a', label: '總覽' },
          { id: 'b', label: '設定' },
        ]}
      />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <UI.Badge status="doing" />
        <UI.InlineCode href="#src/theme.ts:78">src/theme.ts:78</UI.InlineCode>
        <UI.Button variant="primary">儲存</UI.Button>
      </div>
      <UI.Alert tone="info" title="已套用強調色">
        連結與選中的文字自動加深到 4.5:1。
      </UI.Alert>
    </div>
  );
}

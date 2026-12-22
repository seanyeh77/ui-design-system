import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Navigation', height: 220 };

const ITEMS: UI.SegmentedOption<'preview' | 'source'>[] = [
  { value: 'preview', label: '預覽', icon: 'eye' },
  { value: 'source', label: '原始碼', icon: 'file-code' },
];

export default function Preview() {
  const [a, setA] = React.useState<'preview' | 'source'>('preview');
  const [b, setB] = React.useState<'preview' | 'source'>('preview');
  return (
    <div style={{ display: 'grid', gap: 16, maxWidth: 560 }}>
      {/* In a toolbar: icons only, the words in a tooltip; 40 px like the bar's other controls. */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          height: 56,
          padding: '0 8px 0 16px',
          borderRadius: 10,
          background: 'var(--surface)',
          boxShadow: 'var(--shadow-card)',
          fontSize: 13,
        }}
      >
        <span style={{ flex: 1, color: 'var(--ink-muted)' }}>docs / README.md</span>
        <UI.SegmentedControl label="顯示方式" iconOnly value={a} onChange={setA} options={ITEMS} />
      </div>
      <div>
        <UI.SegmentedControl label="顯示方式" value={b} onChange={setB} options={ITEMS} />
      </div>
      <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: 13 }}>{a === 'preview' ? '目前顯示預覽。' : '目前顯示原始碼。'}</p>
    </div>
  );
}

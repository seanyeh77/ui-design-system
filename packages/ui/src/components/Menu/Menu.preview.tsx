import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Overlays', height: 280 };

export default function Preview() {
  const [n, setN] = React.useState('');
  const items: UI.MenuItem[] = [
    {
      label: '編輯',
      icon: 'pencil',
      shortcut: 'E',
      onSelect: () => setN('編輯'),
    },
    {
      label: '刪除',
      icon: 'trash-2',
      shortcut: 'Delete',
      danger: true,
      confirm: { title: '刪除叢集監控？', body: '這個專案的設定和紀錄會一起刪除，無法復原。' },
      onSelect: () => setN('刪除（先跳確認對話框）'),
    },
    {
      label: '複製',
      icon: 'copy',
      shortcut: 'D',
      onSelect: () => setN('複製'),
    },
    {
      label: '封存',
      icon: 'archive',
      shortcut: 'A',
      onSelect: () => setN('封存'),
    },
  ];
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: 20, minHeight: 240 }}>
      <UI.Menu label="叢集監控 的更多操作" items={items} />
      <span style={{ fontSize: 13, color: 'var(--ink-muted)' }}>{n ? '選了：' + n : '左邊的選單會改成左緣對齊，右邊的維持右緣對齊'}</span>
      <UI.Menu label="帳號整合 的更多操作" items={items} />
    </div>
  );
}

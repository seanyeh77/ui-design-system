import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Overlays', height: 120 };

export default function Preview() {
  const [o, setO] = React.useState(false);
  const [n, setN] = React.useState('叢集監控');
  const [d, setD] = React.useState(false);
  function close() {
    setO(false);
    setD(false);
  }
  return (
    <div style={{ padding: 20 }}>
      <UI.Button
        variant="secondary"
        onClick={() => {
          setN('叢集監控');
          setD(false);
          setO(true);
        }}
      >
        編輯專案
      </UI.Button>
      <UI.Drawer
        open={o}
        onOpenChange={(open) => {
          if (!open) close();
        }}
        title="編輯專案"
        dirty={d}
        actions={(requestClose) => [
          <UI.Button key="c" onClick={requestClose}>
            取消
          </UI.Button>,
          <UI.Button key="s" variant="primary" onClick={close}>
            儲存
          </UI.Button>,
        ]}
      >
        <UI.TextField
          label="名稱"
          required
          value={n}
          onChange={(v) => {
            setN(v);
            setD(true);
          }}
        />
        <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>改一下名稱再關閉，會先問要不要放棄變更。</div>
      </UI.Drawer>
    </div>
  );
}

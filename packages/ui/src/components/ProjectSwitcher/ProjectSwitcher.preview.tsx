import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Navigation', height: 520 };

function Demo() {
  const [s, setS] = React.useState('web-build');
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '8px 4px' }}>
      <UI.ProjectSwitcher
        project="web-app"
        status="live"
        value={s}
        onChange={setS}
        options={[
          { id: 'web-build', label: 'web-app', detail: 'build 環境' },
          { id: 'web-rt', label: 'web-app', detail: 'runtime 環境' },
          { id: 'api', label: 'api-server', detail: 'build 環境' },
        ]}
        footer={<UI.Link href="#sources">所有資料來源設定</UI.Link>}
      />
    </div>
  );
}

// One top bar (one header on the page) with a page title, search, help and the switcher with a long status. On a
// phone the status is the mark and the name stays whole; short of room the status words go first, whole.
function Bar({ width }: { width: number }) {
  const [s, setS] = React.useState('live');
  return (
    <div style={{ maxWidth: width, marginTop: 16, border: '1px solid var(--line)', borderRadius: 'var(--radius-md)' }}>
      <UI.TopBar title="檢查筆記" searchLabel="搜尋" onSearch={() => {}}>
        <UI.IconButton icon="question" label="重看導覽" />
        <UI.ProjectSwitcher
          project="web-app"
          status={s === 'live' ? 'live' : 'stale'}
          statusLabel={s === 'live' ? '即時' : '快照 a085bc3'}
          value={s}
          onChange={setS}
          options={[
            { id: 'live', label: 'web-app', detail: 'localhost 即時' },
            { id: 'snap', label: 'web-app', detail: '快照 a085bc3' },
          ]}
        />
      </UI.TopBar>
    </div>
  );
}

export default function Preview() {
  return (
    <div>
      <Demo />
      <Bar width={520} />
    </div>
  );
}

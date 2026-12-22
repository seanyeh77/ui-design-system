import * as UI from '../../index';

export const dsCard = { group: 'Layout', height: 420 };

const items = [
  {
    id: 'f',
    name: 'app_uct_real',
    path: 'src/server/uct_table.h:109',
    children: [
      { id: 'a', name: 'trace_am_short', path: 'src/server/hooks/uct.c:181' },
      { id: 'b', name: 'trace_am_bcopy', path: 'src/server/hooks/uct.c:210' },
      { id: 'c', name: 'trace_put_short', path: 'src/server/hooks/uct.c:246' },
    ],
  },
];

export default function Preview() {
  return (
    <div style={{ maxWidth: 560 }}>
      <UI.Card title="流程" actions={<UI.Button>換起點函式</UI.Button>}>
        <UI.TreeList kind="plain" items={items} defaultOpen={['f']} />
      </UI.Card>
    </div>
  );
}

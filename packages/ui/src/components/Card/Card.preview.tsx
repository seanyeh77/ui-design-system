import * as UI from '../../index';

export const dsCard = { group: 'Layout', height: 620 };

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
      <UI.Page>
        <UI.Card title="流程" actions={<UI.Button>換起點函式</UI.Button>}>
          <UI.TreeList kind="plain" items={items} defaultOpen={['f']} />
        </UI.Card>
        <UI.Grid columns={2}>
          <UI.Card title="Docker 入門" href="#docker" footer={<UI.InfoLine items={['5 關', '約 6 小時']} />}>
            從執行第一個容器開始，學會部署自己的服務，最後寫一份部署報告。
          </UI.Card>
          <UI.Card
            title="SSH 基礎"
            href="#ssh"
            footer={
              <>
                <UI.InfoLine items={['2 關', '約 2 小時']} />
                <UI.Button size="small">繼續</UI.Button>
              </>
            }
          >
            用金鑰登入另一台機器。
          </UI.Card>
        </UI.Grid>
      </UI.Page>
    </div>
  );
}

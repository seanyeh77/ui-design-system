import * as UI from '../../index';
import Preview from './Card.preview';

export default { title: 'Layout/Card', component: UI.Card };

export const Default = { render: () => <Preview /> };

const COURSES = [
  { name: 'Docker 入門', text: '從執行第一個容器開始，學會部署自己的服務，最後寫一份部署報告。', facts: ['5 關', '約 6 小時'], joined: true },
  { name: 'SSH 基礎', text: '學會用金鑰安全地登入另一台機器。', facts: ['2 關', '約 2 小時'] },
  { name: 'Vim 入門', text: '用更少的按鍵完成編輯。', facts: ['2 關', '約 1 小時'], joined: true },
];

/** Each card is a link (`href`); the facts are level, however long the text is. A button in the footer works alone. */
export const RowOfLinks = {
  render: () => (
    <UI.Page>
      <UI.Grid columns={3}>
        {COURSES.map((c) => (
          <UI.Card
            key={c.name}
            title={c.name}
            href={`#${c.name}`}
            actions={c.joined ? <UI.Badge status="done">已加入</UI.Badge> : undefined}
            footer={
              <>
                <UI.InfoLine items={c.facts} />
                {c.joined ? <UI.Button size="small">繼續</UI.Button> : null}
              </>
            }
          >
            {c.text}
          </UI.Card>
        ))}
      </UI.Grid>
    </UI.Page>
  ),
};

/** Tabs over a table in a card without padding: the title, the tab names and the table's text share one left edge. */
export const TabsOverTable = {
  render: () => (
    <UI.Page>
      <UI.Card title="流程" padding={false}>
        <UI.Tabs
          label="流程"
          value="runs"
          items={[
            { id: 'runs', label: '執行紀錄' },
            { id: 'files', label: '檔案' },
          ]}
        />
        <UI.DataTable
          label="執行紀錄"
          urlSync={false}
          columns={[
            { key: 'name', label: '課程' },
            { key: 'facts', label: '內容' },
          ]}
          rows={COURSES.map((c) => ({ id: c.name, name: c.name, facts: c.facts.join('，') }))}
        />
      </UI.Card>
    </UI.Page>
  ),
};

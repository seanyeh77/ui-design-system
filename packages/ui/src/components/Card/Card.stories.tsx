import * as UI from '../../index';
import Preview from './Card.preview';

export default { title: 'Layout/Card', component: UI.Card };

export const Default = { render: () => <Preview /> };

const COURSES = [
  { name: 'Docker 入門', text: '從執行第一個容器開始，學會部署自己的服務，最後寫一份部署報告。', facts: ['5 關', '約 6 小時'], joined: true },
  { name: 'SSH 基礎', text: '學會用金鑰安全地登入另一台機器。', facts: ['2 關', '約 2 小時'] },
  { name: 'Vim 入門', text: '用更少的按鍵完成編輯。', facts: ['2 關', '約 1 小時'], joined: true },
];

/** A row of cards with `footer`: the facts and the buttons are level, however long the text is. */
export const RowWithFooter = {
  render: () => (
    <UI.Page>
      <UI.Grid columns={3}>
        {COURSES.map((c) => (
          <UI.Card
            key={c.name}
            title={c.name}
            actions={c.joined ? <UI.Badge status="done">已加入</UI.Badge> : undefined}
            footer={
              <>
                <UI.InfoLine items={c.facts} />
                <UI.Button>查看課程</UI.Button>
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

import * as UI from '../../index';
import Preview from './Section.preview';

export default { title: 'Layout/Section', component: UI.Section };

export const Default = { render: () => <Preview /> };

/** In a Card (no frame of its own), without icons, with actions; the carets still line up. */
export const InCard = {
  render: () => (
    <UI.Card title="概觀">
      <UI.SectionGroup bar={false}>
        <UI.Section title="設定" summary="8 項" defaultOpen actions={<UI.IconButton icon="copy" label="複製" onClick={() => {}} />}>
          <UI.DetailList
            items={[
              { label: '多久讀一次', value: '10 秒' },
              { label: '資料保留', value: '30 天' },
            ]}
          />
        </UI.Section>
        <UI.Section title="過去的紀錄">沒有紀錄。</UI.Section>
      </UI.SectionGroup>
    </UI.Card>
  ),
};

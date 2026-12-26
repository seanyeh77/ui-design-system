import * as UI from '../../index';
import Preview from './PageHeader.preview';

export default { title: 'Layout/PageHeader', component: UI.PageHeader };

export const Default = { render: () => <Preview /> };

/** 往下捲：狀態和「更新」留在頂部。 */
export const Sticky = {
  render: () => (
    <div style={{ height: 420, overflowY: 'auto', padding: 16 }}>
      <UI.PageHeader
        sticky
        title="第一個容器"
        status={<UI.Badge tone="warning">1 項還沒更新</UI.Badge>}
        changes={[{ label: '欄位 9', to: '新的內容', name: 'f9' }]}
        primary={{ label: '更新', onClick: () => {} }}
      />
      <div style={{ display: 'grid', gap: 16, marginTop: 32 }}>
        {Array.from({ length: 12 }, (_, i) => (
          <UI.TextField key={i} label={`欄位 ${i + 1}`} name={`f${i + 1}`} />
        ))}
      </div>
    </div>
  ),
};

export const WithoutTitle = {
  render: () => <UI.PageHeader status={<UI.Badge status="done" />} meta="上次部署 2026/11/24（二）18:02" primary={{ label: '重新部署', onClick: () => {} }} />,
};

import * as UI from '../../index';

export const dsCard = { group: 'Layout', height: 220 };

export default function Preview() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <UI.Breadcrumb items={[{ label: '訂單', href: '#orders' }, { label: '#1024' }]} />
      <UI.PageHeader
        title="訂單 #1024"
        status={<UI.Badge status="doing">出貨中</UI.Badge>}
        meta={['建立於 2026/11/04（三）', '負責人 王小明']}
        primary={{ label: '出貨', onClick: () => {} }}
        actions={[
          { label: '編輯', icon: 'pencil-simple', onClick: () => {} },
          { label: '列印', icon: 'printer', onClick: () => {} },
        ]}
        more={[{ label: '刪除', icon: 'trash', danger: true, confirm: { title: '刪除訂單 #1024？' }, onSelect: () => {} }]}
      />
    </div>
  );
}

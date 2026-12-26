import * as UI from '../../index';

export const dsCard = { group: 'Layout', height: 320 };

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
          { label: '編輯', onClick: () => {} },
          { label: '列印', onClick: () => {} },
        ]}
        more={[{ label: '刪除', danger: true, confirm: { title: '刪除訂單 #1024？' }, onSelect: () => {} }]}
      />
      <UI.PageHeader
        title="用 Docker Compose 部署一個有資料庫的網站"
        status={<UI.Badge tone="warning">2 項還沒更新</UI.Badge>}
        changes={[
          { label: '關卡名稱', from: '部署網站', to: '用 Docker Compose 部署一個有資料庫的網站', name: 'title' },
          { label: '預估時間', from: '30 分鐘', to: '20 分鐘', name: 'minutes' },
        ]}
        meta="第 12 關"
        primary={{ label: '更新', onClick: () => {} }}
        actions={[{ label: '預覽', onClick: () => {} }]}
      />
    </div>
  );
}

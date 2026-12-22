import * as UI from '../../index';

export const dsCard = { group: 'Status', height: 220 };

const all: UI.BadgePreset[] = ['draft', 'doing', 'review', 'done', 'fail', 'closed', 'paused', 'online', 'offline'];

export default function Preview() {
  return (
    <div className="ui-stack">
      <div className="ui-row" style={{ padding: 0, gap: 'var(--space-2) var(--space-5)' }}>
        {all.map((s) => (
          <UI.Badge key={s} status={s} />
        ))}
      </div>
      <UI.Card title="訂單狀態">
        <div className="ui-row" style={{ padding: 0, gap: 'var(--space-2) var(--space-5)' }}>
          <UI.Badge tone="neutral">待付款</UI.Badge>
          <UI.Badge tone="info">出貨中</UI.Badge>
          <UI.Badge tone="success">已付款</UI.Badge>
          <UI.Badge tone="warning">庫存不足</UI.Badge>
          <UI.Badge tone="danger">付款失敗</UI.Badge>
        </div>
      </UI.Card>
    </div>
  );
}

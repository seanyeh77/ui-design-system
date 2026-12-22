import * as UI from '../../index';

export const dsCard = { group: 'Monitoring', height: 640 };

const t = (hh: number, mm: number) => new Date(2026, 10, 20, hh, mm);
const EVENTS = [
  { time: t(14, 10), kind: 'alert', text: 'B 區進氣溫度到達注意線 27 °C' },
  { time: t(16, 20), kind: 'alert', text: 'F 區進氣溫度超過上限 29 °C' },
  { time: t(16, 5), kind: 'switch', text: '控制從 PID 切回 AI 最佳化' },
  { time: t(15, 42), kind: 'ai', text: 'AI 調高 2 號空調風量 10%' },
  { time: t(14, 58), kind: 'manual', text: '值班人員把 B 區設定溫度改成 24 °C' },
];

export default function Preview() {
  return (
    <div style={{ padding: 20, display: 'grid', gap: 16, maxWidth: 520 }}>
      <UI.Card title="近 4 小時的事件">
        <UI.EventTimeline label="近 4 小時的事件" events={EVENTS} empty="近 4 小時沒有事件" />
      </UI.Card>
      <UI.Card title="訂單 #1024 的紀錄">
        <UI.EventTimeline
          label="訂單 #1024 的紀錄"
          kinds={{
            created: { icon: 'plus', label: '建立' },
            paid: { icon: 'check-circle', label: '付款', tone: 'success' },
            refund: { icon: 'arrow-u-up-left', label: '退款', tone: 'warning' },
          }}
          events={[
            { time: new Date(2026, 10, 24, 15, 2), kind: 'refund', text: `退回 1 件商品 ${UI.format.money(320)}`, actor: '林小姐' },
            { time: new Date(2026, 10, 24, 9, 12), kind: 'paid', text: `信用卡付款 ${UI.format.money(1280)}`, actor: '王小明' },
            { time: new Date(2026, 10, 23, 18, 40), kind: 'created', text: '建立訂單', actor: '王小明' },
          ]}
        />
      </UI.Card>
      <UI.Card title="近 1 小時的事件">
        <UI.EventTimeline label="近 1 小時的事件" events={[]} empty="近 1 小時沒有事件" />
      </UI.Card>
    </div>
  );
}

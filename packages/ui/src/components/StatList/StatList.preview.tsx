import * as UI from '../../index';

export const dsCard = { group: 'Data', height: 420 };

export default function Preview() {
  return (
    <UI.Page>
      <UI.Card title="機房環境">
        <UI.StatList
          items={[
            { label: '氣溫', value: 24.3, unit: '°C', decimals: 1, delta: 0.3 },
            { label: '相對濕度', value: 58, unit: '%', decimals: 0, delta: -2 },
          ]}
        />
      </UI.Card>
      <UI.Card title="下一回合預測">
        <UI.StatList
          items={[
            { label: '下一回合最高', value: 27.4, unit: '°C', decimals: 1, tone: 'warning', note: '接近上限' },
            { label: '離上限', value: 0.6, unit: '°C', decimals: 1, note: '上限 28 °C' },
            { label: '最新回合', value: 1284, unit: '回' },
          ]}
        />
      </UI.Card>
      <UI.Card title="本月用量">
        <UI.StatList
          items={[
            { label: '費用', value: 12840, format: 'money', delta: -1200, compareLabel: '較上月', direction: 'down' },
            { label: '失敗工作', value: 12, unit: '件', tone: 'danger', note: '需要處理', delta: 5, compareLabel: '較昨天', direction: 'down' },
            { label: '使用者', value: 86, unit: '人' },
            { label: '等待時間', value: null, unit: '分' },
          ]}
        />
      </UI.Card>
    </UI.Page>
  );
}

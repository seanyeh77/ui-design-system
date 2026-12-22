import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Forms', height: 420 };

const cities = ['台北', '新北', '桃園', '台中', '台南', '高雄', '基隆', '新竹', '嘉義', '苗栗', '彰化', '南投', '雲林', '屏東', '宜蘭', '花蓮', '台東'].map(
  (c) => ({ value: c, label: c }),
);

export default function Preview() {
  const [a, setA] = React.useState('week');
  const [b, setB] = React.useState('');
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))',
        gap: 20,
        padding: 20,
        minHeight: 380,
        alignItems: 'start',
        alignContent: 'start',
      }}
    >
      <UI.Select
        label="頻率（3 個選項）"
        value={a}
        onChange={setA}
        options={[
          { value: 'day', label: '每天' },
          { value: 'week', label: '每週' },
          { value: 'month', label: '每月' },
        ]}
      />
      <UI.Select label="城市（17 個選項）" required value={b} onChange={setB} options={cities} />
    </div>
  );
}

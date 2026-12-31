import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Forms', height: 260 };

export default function Preview() {
  const [size, setSize] = React.useState(40);
  const [limit, setLimit] = React.useState(90);
  return (
    <div style={{ display: 'grid', gap: 24, maxWidth: 360, padding: 20 }}>
      <UI.Slider label="縮圖大小" value={size} onChange={setSize} unit="%" />
      <UI.Slider
        label="閒置多久後登出"
        value={limit}
        onChange={setLimit}
        min={15}
        max={240}
        step={15}
        format={(v) => (v < 60 ? `${v} 分鐘` : `${v / 60} 小時`)}
        hint="從最後一次操作開始計算。"
      />
      <UI.Slider label="播放音量" value={25} unit="%" disabled />
    </div>
  );
}

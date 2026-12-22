import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Forms', height: 320 };

export default function Preview() {
  const [v, setV] = React.useState('py');
  return (
    <div style={{ padding: 20 }}>
      <UI.ChoiceCard
        label="程式語言"
        value={v}
        onChange={setV}
        options={[
          { value: 'py', title: 'Python', note: '推薦', description: '語法簡單，適合第一次寫題。', meta: ['時間上限 3 倍', '記憶體 256 MB'] },
          { value: 'cpp', title: 'C++', description: '執行最快，適合時間限制緊的題目。', meta: ['時間上限 1 倍', '記憶體 256 MB'] },
          {
            value: 'go',
            title: 'Go',
            description: '標準函式庫完整，編譯快。',
            meta: ['時間上限 2 倍', '記憶體 512 MB'],
            disabled: true,
            reason: '這一題不支援 Go',
          },
        ]}
      />
    </div>
  );
}

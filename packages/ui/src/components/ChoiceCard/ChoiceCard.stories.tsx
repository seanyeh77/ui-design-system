import * as React from 'react';
import * as UI from '../../index';

export default { title: 'Forms/ChoiceCard', component: UI.ChoiceCard };

const languages: UI.ChoiceCardOption[] = [
  { value: 'py', title: 'Python', note: '推薦', description: '語法簡單，適合第一次寫題。', meta: ['時間上限 3 倍', '記憶體 256 MB'] },
  { value: 'cpp', title: 'C++', description: '執行最快，適合時間限制緊的題目。', meta: ['時間上限 1 倍', '記憶體 256 MB'] },
  { value: 'go', title: 'Go', description: '標準函式庫完整，編譯快。', meta: ['時間上限 2 倍', '記憶體 512 MB'], disabled: true, reason: '這一題不支援 Go' },
];

function D() {
  const [v, setV] = React.useState('py');
  return (
    <div style={{ padding: 20 }}>
      <UI.ChoiceCard label="程式語言" value={v} onChange={setV} options={languages} />
    </div>
  );
}
export const Default = { render: () => <D /> };

export const Difficulty = {
  render: () => (
    <div style={{ padding: 20 }}>
      <UI.ChoiceCard
        label="難度"
        defaultValue="mid"
        options={[
          { value: 'easy', title: '入門', description: '一個迴圈就能解的題目。' },
          { value: 'mid', title: '進階', description: '需要排序、二分搜尋或簡單的動態規劃。' },
          { value: 'hard', title: '挑戰', description: '圖論和進階資料結構，適合準備比賽。' },
        ]}
      />
    </div>
  ),
};

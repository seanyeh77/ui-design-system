import * as UI from '../../index';
import Preview from './ChoiceCard.preview';

export default { title: 'Forms/ChoiceCard', component: UI.ChoiceCard };

export const Default = { render: () => <Preview /> };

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

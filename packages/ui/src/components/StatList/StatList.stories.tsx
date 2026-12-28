import * as UI from '../../index';
import Preview from './StatList.preview';

export default { title: 'Data/StatList', component: UI.StatList };

export const Default = { render: () => <Preview /> };

/** 260 px wide: two columns, a long name cut, a long figure smaller. */
export const Narrow = {
  render: () => (
    <div style={{ width: 260 }}>
      <UI.StatList
        items={[
          { label: '過去 30 天的平均等待時間', value: 46, unit: '分' },
          { label: '總費用', value: 128400000, format: 'money' },
          { label: '使用者', value: 86, unit: '人' },
        ]}
      />
    </div>
  ),
};

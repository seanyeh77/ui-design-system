import * as UI from '../../index';
import Preview from './BarList.preview';

export default { title: 'Data/BarList', component: UI.BarList };

export const Default = { render: () => <Preview /> };

/** Merchants: no fixed colors, so every bar is chart-1; the share is of all spending (total). */
export const Merchants = {
  render: () => (
    <div style={{ padding: 20, maxWidth: 480 }}>
      <UI.Card title="商家排行">
        <UI.BarList
          label="本月商家排行"
          currency="TWD"
          total={47750}
          items={[
            { label: '全聯福利中心', value: 8420 },
            { label: 'Uber Eats', value: 5310 },
            { label: '台灣大車隊', value: 2860 },
            { label: '誠品書店', value: 1290 },
          ]}
        />
      </UI.Card>
    </div>
  ),
};

/** One bar picked from the start. */
export const Picked = {
  render: () => (
    <UI.BarList
      label="本月支出分類"
      currency="TWD"
      items={[
        { label: '居住', value: 18000 },
        { label: '餐飲', value: 12800 },
      ]}
      value="餐飲"
      onChange={() => {}}
    />
  ),
};

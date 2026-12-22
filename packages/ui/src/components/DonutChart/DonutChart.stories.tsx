import * as UI from '../../index';
import Preview from './DonutChart.preview';

export default { title: 'Data/DonutChart', component: UI.DonutChart };

export const Default = { render: () => <Preview /> };

/** One slice picked from the start. */
export const Picked = {
  render: () => (
    <UI.DonutChart
      label="本月支出"
      currency="TWD"
      data={[
        { label: '居住', value: 18000 },
        { label: '餐飲', value: 12800 },
      ]}
      value="餐飲"
      onChange={() => {}}
    />
  ),
};

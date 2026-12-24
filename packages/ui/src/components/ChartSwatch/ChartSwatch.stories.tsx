import * as UI from '../../index';
import Preview from './ChartSwatch.preview';

export default { title: 'Data/ChartSwatch', component: UI.ChartSwatch };

export const Default = { render: () => <Preview /> };

/** By number, for a series of a LineChart or BarChart. */
export const ByNumber = {
  render: () => (
    <p>
      <UI.ChartSwatch color={1} />
      收入，
      <UI.ChartSwatch color={3} />
      預測
    </p>
  ),
};

import * as UI from '../../index';
import Preview from './Change.preview';

export default { title: 'Data/Change', component: UI.Change };

export const Default = { render: () => <Preview /> };

/** Market moves (red up, green down) and money in and out. */
export const Kinds = {
  render: () => (
    <div style={{ display: 'grid', gap: 8 }}>
      <span>
        0050 196.35 <UI.Change value={1.85} />
      </span>
      <span>
        2330 1,085 <UI.Change value={-15} decimals={0} />
      </span>
      <span>
        中華電 126.50 <UI.Change value={0} />
      </span>
      <span>
        薪資 <UI.Change kind="money" value={52000} currency="TWD" />
      </span>
      <span>
        房租 <UI.Change kind="money" value={-18000} currency="TWD" />
      </span>
    </div>
  ),
};

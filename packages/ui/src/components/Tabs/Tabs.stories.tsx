import * as React from 'react';
import * as UI from '../../index';
import Preview from './Tabs.preview';

export default { title: 'Navigation/Tabs', component: UI.Tabs };

export const Default = { render: () => <Preview /> };

/** Counts on tabs of different content carry their unit: `unit` on Tabs, or on one item. A filter summary with counts is
 *  DataTable's `summary`, not Tabs. */
export const WithCounts = {
  render: function WithCounts() {
    const [val, setVal] = React.useState('overview');
    return (
      <UI.Tabs
        label="專案"
        value={val}
        onChange={setVal}
        items={[
          { id: 'overview', label: '總覽' },
          { id: 'files', label: '檔案', count: 12, unit: '個' },
          { id: 'comments', label: '留言', count: 6, unit: '則' },
          { id: 'deploys', label: '部署', count: 3, unit: '次' },
        ]}
      />
    );
  },
};

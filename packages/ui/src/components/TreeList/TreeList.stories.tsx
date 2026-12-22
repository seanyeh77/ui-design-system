import * as React from 'react';
import * as UI from '../../index';
import Preview from './TreeList.preview';

export default { title: 'Data/TreeList', component: UI.TreeList };

export const Default = { render: () => <Preview /> };

/** Categories the person orders and nests: drag the grip (24 px sideways changes the level) or use the keyboard. */
export const Reorder = {
  render: function Reorder() {
    const [items, setItems] = React.useState<UI.TreeNode[]>([
      {
        id: 'food',
        name: '餐飲',
        children: [
          { id: 'breakfast', name: '早餐' },
          { id: 'out', name: '外食' },
        ],
      },
      {
        id: 'home',
        name: '居家',
        children: [
          { id: 'bills', name: '水電' },
          { id: 'daily', name: '日用品' },
        ],
      },
      { id: 'car', name: '交通' },
    ]);
    return (
      <div style={{ padding: 20, maxWidth: 480 }}>
        <UI.TreeList kind="plain" title="分類" items={items} defaultOpen={['food', 'home']} onReorder={(next) => setItems(next)} />
      </div>
    );
  },
};

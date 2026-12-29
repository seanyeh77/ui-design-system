import * as React from 'react';
import * as UI from '../../index';
import Preview from './EditorTabs.preview';

export default { title: 'Code/EditorTabs', component: UI.EditorTabs };

export const Default = { render: () => <Preview /> };

/** 360 px with 9 tabs: the row scrolls, + and the actions stay; a long name is cut. */
export const Many = {
  render: function Render() {
    const [open, setOpen] = React.useState('6');
    const items = Array.from({ length: 9 }, (_, i) => ({
      id: String(i),
      label: i === 6 ? 'a_very_long_file_name_for_a_tab.config.ts' : `file_${i}.ts`,
      icon: 'file-code' as const,
    }));
    return (
      <div style={{ width: 360 }}>
        <UI.EditorTabs
          label="檔案"
          items={items}
          value={open}
          onChange={setOpen}
          onClose={() => {}}
          add={<UI.IconButton variant="quiet" icon="plus" label="新增檔案" />}
          actions={<UI.IconButton variant="quiet" icon="columns" label="左右分割" />}
        />
      </div>
    );
  },
};

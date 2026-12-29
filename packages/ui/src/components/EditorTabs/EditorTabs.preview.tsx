import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Code', height: 420 };

type Row = { items: UI.EditorTab[]; open: string };
const START: Row[] = [
  {
    items: [
      { id: 'main', label: 'main.c', icon: 'file-code' },
      { id: 'list', label: 'linked_list.c', icon: 'file-code' },
      { id: 'notes', label: 'README.md', icon: 'file-text' },
      { id: 'make', label: 'Makefile', icon: 'file' },
    ],
    open: 'list',
  },
  {
    items: [
      { id: 't1', label: 'bash', icon: 'terminal-window' },
      { id: 't2', label: 'gdb', icon: 'terminal-window' },
    ],
    open: 't1',
  },
];

export default function Preview() {
  const [rows, setRows] = React.useState(START);
  const [live, setLive] = React.useState(0);
  const count = React.useRef(0);
  const edit = (r: number, f: (row: Row) => Row) => setRows((all) => all.map((row, i) => (i === r ? f(row) : row)));
  const close = (r: number, id: string) =>
    edit(r, ({ items, open }) => {
      const at = items.findIndex((t) => t.id === id);
      const left = items.filter((t) => t.id !== id);
      return { items: left, open: open === id ? left[Math.min(at, left.length - 1)].id : open };
    });
  const move = (r: number, id: string, beforeId: string | null) =>
    setRows((all) => {
      const from = all.findIndex((row) => row.items.some((t) => t.id === id));
      const tab = all[from].items.find((t) => t.id === id);
      // A row keeps at least one tab.
      if (!tab || (from !== r && all[from].items.length === 1)) return all;
      return all.map((row, i) => {
        const items = row.items.filter((t) => t.id !== id);
        if (i === r) {
          items.splice(beforeId ? items.findIndex((t) => t.id === beforeId) : items.length, 0, tab);
          return { items, open: id };
        }
        return { items, open: items.some((t) => t.id === row.open) ? row.open : items[0].id };
      });
    });
  return (
    <UI.Page>
      {rows.map((row, r) => (
        <div key={r} style={{ border: '1px solid var(--line)' }}>
          <UI.EditorTabs
            label={r ? '終端機' : '檔案'}
            items={row.items.map((t) => ({ ...t, closable: row.items.length > 1 }))}
            value={row.open}
            onChange={(id) => {
              setLive(r);
              edit(r, (x) => ({ ...x, open: id }));
            }}
            onClose={(id) => close(r, id)}
            onMove={(id, beforeId) => {
              setLive(r);
              move(r, id, beforeId);
            }}
            group="preview"
            live={live === r}
            idPrefix={'row' + r}
            add={
              <UI.IconButton
                variant="quiet"
                icon="plus"
                label={r ? '新增終端機' : '新增檔案'}
                onClick={() => {
                  const id = 'new' + ++count.current;
                  setLive(r);
                  edit(r, ({ items }) => ({
                    items: [...items, { id, label: r ? 'bash' : `未命名 ${count.current}`, icon: r ? 'terminal-window' : 'file' }],
                    open: id,
                  }));
                }}
              />
            }
          />
          <div
            role="tabpanel"
            id={`row${r}-panel-${row.open}`}
            aria-labelledby={`row${r}-tab-${row.open}`}
            tabIndex={0}
            style={{ padding: 16, height: 96, background: 'var(--surface)' }}
          >
            {row.items.find((t) => t.id === row.open)?.label} 的內容
          </div>
        </div>
      ))}
    </UI.Page>
  );
}

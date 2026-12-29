import * as React from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { EditorTabs, IconButton, type EditorTab, type EditorTabsProps } from '../../index';

afterEach(cleanup);

const tabs = (names: string): EditorTab[] => [...names].map((n) => ({ id: n, label: n + '.ts', icon: 'file' }));
const tab = (n: string) => screen.getByRole('tab', { name: n + '.ts' });
const box = (n: string) => tab(n).parentElement as HTMLElement;

/** One row that keeps its own state. */
function Row({ start = 'abc', onMove, width = 600, ...p }: Partial<EditorTabsProps> & { start?: string; width?: number }) {
  const [items, setItems] = React.useState(() => tabs(start));
  const [value, setValue] = React.useState(start[0]);
  return (
    <div style={{ width }}>
      <EditorTabs
        label="檔案"
        items={items.map((t) => ({ ...t, closable: items.length > 1 }))}
        value={value}
        onChange={setValue}
        onClose={(id) => {
          const left = items.filter((t) => t.id !== id);
          setItems(left);
          if (id === value) setValue(left[0].id);
        }}
        onMove={(id, before) => {
          onMove?.(id, before);
          const rest = items.filter((t) => t.id !== id);
          const moved = items.find((t) => t.id === id);
          if (moved) rest.splice(before ? rest.findIndex((t) => t.id === before) : rest.length, 0, moved);
          setItems(rest);
        }}
        {...p}
      />
    </div>
  );
}
const order = () =>
  screen
    .getAllByRole('tab')
    .map((t) => t.textContent?.[0])
    .join('');

test('← → Home End pick a tab and keep the focus on it; Enter and a click say the content may take it', async () => {
  const onChange = vi.fn();
  const { rerender } = render(<EditorTabs label="檔案" items={tabs('abc')} value="a" onChange={onChange} />);
  await userEvent.tab();
  expect(document.activeElement).toBe(tab('a'));
  await userEvent.keyboard('{ArrowLeft}');
  expect(onChange).toHaveBeenLastCalledWith('c', { keyboard: true });
  rerender(<EditorTabs label="檔案" items={tabs('abc')} value="c" onChange={onChange} />);
  expect(document.activeElement).toBe(tab('c'));
  await userEvent.keyboard('{Home}');
  expect(onChange).toHaveBeenLastCalledWith('a', { keyboard: true });
  await userEvent.click(tab('b'));
  expect(onChange).toHaveBeenLastCalledWith('b', { keyboard: false });
  tab('c').focus();
  await userEvent.keyboard('{Enter}');
  expect(onChange).toHaveBeenLastCalledWith('c', { keyboard: false });
});

test('Delete, a middle click and × close; the last tab stays; the focus goes to the open tab', async () => {
  render(<Row start="abcd" />);
  await userEvent.tab();
  await userEvent.keyboard('{Delete}');
  expect(order()).toBe('bcd');
  await expect.poll(() => document.activeElement).toBe(tab('b'));
  fireEvent(tab('d'), new MouseEvent('auxclick', { bubbles: true, button: 1 }));
  expect(order()).toBe('bc');
  // The × is not a button inside the tab; screen readers have one after the row.
  await userEvent.click(box('c').querySelector('.ui-etab-x') as Element);
  expect(order()).toBe('b');
  await userEvent.keyboard('{Delete}');
  expect(order()).toBe('b');
  expect(screen.queryByRole('button', { name: /關閉/ })).toBeNull();
});

test('× shows on the open tab, and on others on keyboard focus', () => {
  render(<Row />);
  const x = (n: string) => getComputedStyle(box(n).querySelector('.ui-etab-x') as Element).opacity;
  expect([x('a'), x('b')]).toEqual(['1', '0']);
  expect(screen.getByRole('button', { name: '關閉 a.ts' })).toBeTruthy();
});

test('Shift + arrows move the tab, and it keeps the focus', async () => {
  const onMove = vi.fn();
  render(<Row onMove={onMove} />);
  await userEvent.tab();
  await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}');
  expect(onMove).not.toHaveBeenCalled();
  await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
  expect(onMove).toHaveBeenLastCalledWith('a', 'c');
  expect(order()).toBe('bac');
  await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
  expect(onMove).toHaveBeenLastCalledWith('a', null);
  expect(order()).toBe('bca');
  await expect.poll(() => document.activeElement).toBe(tab('a'));
});

/** Drags `from` over the left or right half of `to`, and drops there. */
async function drag(from: Element, to: Element, right: boolean) {
  const dataTransfer = new DataTransfer();
  const r = to.getBoundingClientRect();
  const init = { bubbles: true, cancelable: true, dataTransfer, clientX: right ? r.right - 2 : r.left + 2, clientY: r.top + 5 };
  const send = (el: Element, type: string) => act(() => void el.dispatchEvent(new DragEvent(type, init)));
  send(from, 'dragstart');
  await act(() => new Promise((r) => requestAnimationFrame(() => r(undefined))));
  send(to, 'dragover');
  const line = document.querySelector('.ui-etab-line')?.parentElement?.getAttribute('data-id');
  send(to, 'drop');
  send(from, 'dragend');
  return line;
}

test('drag: a line shows where it lands; dropping it where it was does nothing', async () => {
  const onMove = vi.fn();
  render(<Row onMove={onMove} />);
  expect(await drag(box('a'), box('b'), false)).toBeUndefined();
  expect(onMove).not.toHaveBeenCalled();
  expect(await drag(box('c'), box('a'), false)).toBe('a');
  expect(onMove).toHaveBeenLastCalledWith('c', 'a');
  expect(order()).toBe('cab');
  await drag(box('c'), box('b'), true);
  expect(onMove).toHaveBeenLastCalledWith('c', null);
  expect(order()).toBe('abc');
});

test('drag between rows: only with the same group; the drag ends once, after the drop, even when its tab is gone', async () => {
  const log: string[] = [];
  function Two({ other }: { other: string }) {
    const [a, setA] = React.useState(tabs('ab'));
    const [b, setB] = React.useState(tabs('x'));
    return (
      <>
        <EditorTabs
          label="一"
          items={a}
          value="b"
          onChange={() => {}}
          group="g"
          onMove={() => {}}
          onDragStart={(id) => log.push('start ' + id)}
          onDragEnd={() => log.push('end')}
        />
        <EditorTabs
          label="二"
          items={b}
          value="x"
          onChange={() => {}}
          group={other}
          onMove={(id, before) => {
            log.push(`move ${id} ${before}`);
            setA(a.filter((t) => t.id !== id));
            setB([...tabs(id), ...b]);
          }}
        />
      </>
    );
  }
  const { unmount } = render(<Two other="h" />);
  await drag(box('a'), box('x'), false);
  await expect.poll(() => log).toEqual(['start a', 'end']);
  unmount();
  log.length = 0;
  render(<Two other="g" />);
  await drag(box('a'), box('x'), false);
  await expect.poll(() => log).toEqual(['start a', 'move a x', 'end']);
});

test('many tabs: the row scrolls, the open tab is in view, + and the actions stay', async () => {
  const names = 'abcdefghijklmnop';
  const { container, rerender } = render(<div />);
  const view = (value: string) =>
    rerender(
      <div style={{ width: 360 }}>
        <EditorTabs
          label="檔案"
          items={tabs(names)}
          value={value}
          onChange={() => {}}
          add={<IconButton variant="quiet" icon="plus" label="新增" />}
          actions={<IconButton variant="quiet" icon="columns" label="分割" />}
        />
      </div>,
    );
  for (const v of ['n', 'a', 'p', 'h']) {
    view(v);
    const row = container.querySelector('.ui-etabs-track') as HTMLElement;
    await expect
      .poll(() => {
        const t = box(v).getBoundingClientRect();
        const r = row.getBoundingClientRect();
        return t.left >= r.left - 0.5 && t.right <= r.right + 0.5;
      })
      .toBe(true);
    expect(row.scrollWidth).toBeGreaterThan(row.clientWidth);
  }
  const root = container.querySelector('.ui-etabs') as HTMLElement;
  expect(root.offsetHeight).toBe(36);
  expect(screen.getByRole('button', { name: '分割' }).getBoundingClientRect().right).toBeLessThanOrEqual(root.getBoundingClientRect().right);
});

test('the open tab has the ground given, and its ids link it to its panel', () => {
  render(<EditorTabs label="終端機" items={tabs('ab')} value="b" onChange={() => {}} ground="rgb(1, 2, 3)" idPrefix="term" />);
  expect(getComputedStyle(box('b')).backgroundColor).toBe('rgb(1, 2, 3)');
  expect([tab('b').id, tab('b').getAttribute('aria-controls'), tab('a').getAttribute('aria-controls')]).toEqual(['term-tab-b', 'term-panel-b', null]);
});

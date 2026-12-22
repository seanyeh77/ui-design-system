import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { act, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { DataTable, type DataTableProps } from '../../index';

// urlSync: the search field, the filters and the sort in the page's address, and back from it.

type Item = { id: string; name: string; kind: string };
const ROWS: Item[] = [
  { id: 'a', name: 'alpha', kind: 'x' },
  { id: 'b', name: 'beta', kind: 'y' },
  { id: 'c', name: 'gamma', kind: 'y' },
];
const at = (search: string) => history.replaceState(null, '', location.pathname + search);
const table = (extra: Partial<DataTableProps<Item>> = {}) => (
  <DataTable<Item>
    label="項目"
    rows={ROWS}
    columns={[
      { key: 'name', label: '名稱' },
      { key: 'kind', label: '種類' },
    ]}
    {...(extra as object)}
  />
);
const names = (root: ParentNode = document) => [...root.querySelectorAll('.ui-dt-body [data-col="name"]')].map((x) => x.textContent);
const box = () => screen.getByRole<HTMLInputElement>('searchbox');

beforeEach(() => at(''));
afterEach(() => {
  vi.restoreAllMocks();
  at('');
});

test('a search without filters goes into the URL, comes back on the next visit and leaves when cleared', async () => {
  const user = userEvent.setup();
  at('?tab=2#part');
  const { unmount } = render(table());
  expect(location.search + location.hash).toBe('?tab=2#part');
  await user.type(box(), 'beta');
  await waitFor(() => expect(location.search + location.hash).toBe('?tab=2&q=beta#part'));
  unmount();
  // Leaving the page's table does not take the search away: a reload or a shared link finds it.
  expect(location.search).toBe('?tab=2&q=beta');
  render(table());
  expect(box().value).toBe('beta');
  expect(names()).toEqual(['beta']);
  expect(location.search).toBe('?tab=2&q=beta');
  await user.clear(box());
  await waitFor(() => expect(location.search).toBe('?tab=2'));
  expect(names()).toEqual(['alpha', 'beta', 'gamma']);
});

test('urlKey names the search parameter; two tables with their own keys do not touch each other', async () => {
  const user = userEvent.setup();
  at('?two.q=gamma');
  render(
    <>
      <div data-testid="one">{table({ urlKey: 'one' })}</div>
      <div data-testid="two">{table({ urlKey: 'two' })}</div>
    </>,
  );
  expect(names(screen.getByTestId('one')).length).toBe(3);
  expect(names(screen.getByTestId('two'))).toEqual(['gamma']);
  await user.type(screen.getAllByRole('searchbox')[0], 'al');
  await waitFor(() => expect(location.search).toBe('?two.q=gamma&one.q=al'));
});

test('urlSync={false}: the search is neither read nor written', async () => {
  at('?q=beta');
  render(table({ urlSync: false }));
  expect(box().value).toBe('');
  expect(names().length).toBe(3);
  await userEvent.setup().type(box(), 'gam');
  expect(names()).toEqual(['gamma']);
  expect(location.search).toBe('?q=beta');
});

test.each([
  ['search={false}', { search: false as const }],
  ['toolbar={false}', { toolbar: false }],
])('%s: no search field, so ?q= is left alone and hides no row', async (_, props) => {
  at('?q=beta');
  const { unmount } = render(table(props));
  expect(names().length).toBe(3);
  expect(location.search).toBe('?q=beta');
  unmount();
  // With filters, they are written and the page's own q stays.
  at('?q=beta&kind=y');
  render(table({ ...props, filters: [{ key: 'kind', label: '種類' }] }));
  expect(names()).toEqual(['beta', 'gamma']);
  await userEvent.setup().click(screen.getByRole('button', { name: '移除篩選：種類：y' }));
  await waitFor(() => expect(location.search).toBe('?q=beta'));
});

test('server rendering: the whole table, then after hydration what the URL asks for, without a mismatch', async () => {
  const search = '?q=a&kind=y&sort=-name';
  at(search);
  const tree = table({ filters: [{ key: 'kind', label: '種類' }] });
  const host = document.createElement('div');
  host.innerHTML = renderToString(tree);
  // The server does not know the address: every row, in the rows' order.
  expect(names(host)).toEqual(['alpha', 'beta', 'gamma']);
  document.body.append(host);
  const errors: unknown[] = [];
  let root!: ReturnType<typeof hydrateRoot>;
  await act(async () => {
    root = hydrateRoot(host, tree, { onRecoverableError: (e) => errors.push(e) });
  });
  await waitFor(() => expect(names(host)).toEqual(['gamma', 'beta']));
  expect(errors).toEqual([]);
  expect(new URLSearchParams(location.search).toString()).toBe(new URLSearchParams(search).toString());
  await act(async () => root.unmount());
  host.remove();
});

test('two tables that share a URL parameter warn; with their own keys, or one after the other, they do not', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const shared = () => warn.mock.calls.filter(([m]) => String(m).includes('same URL parameter'));
  const { unmount } = render(
    <>
      {table({ urlKey: 'one' })}
      {table({ urlKey: 'two' })}
      {table({ urlSync: false })}
      {table({ urlSync: false })}
    </>,
  );
  unmount();
  render(table()).unmount();
  render(table()).unmount();
  expect(shared()).toEqual([]);
  render(
    <>
      {table()}
      {table()}
    </>,
  );
  expect(shared()[0][0]).toMatch(/\bq\b.*urlKey/);
});

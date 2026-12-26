import { afterEach, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { cleanup, render } from '@testing-library/react';
import * as UI from './index';

afterEach(async () => {
  cleanup();
  await page.viewport(1280, 800);
});

test.each([390, 1280])('at %i px every framed control is 40 px tall', async (width) => {
  await page.viewport(width, 844);
  const options = [
    { value: 'a', label: '一組' },
    { value: 'b', label: '二組' },
  ];
  const { container } = render(
    <div>
      <UI.Button>加入團體</UI.Button>
      <UI.IconButton label="複製" icon="copy" />
      <UI.TextField label="名稱" />
      <UI.TextField label="密碼" type="password" />
      <UI.SearchField label="搜尋" value="abc" onChange={() => {}} />
      <UI.Select label="組別" options={options} value="a" onChange={() => {}} />
      <UI.MultiSelect label="標籤" options={options} value={['a']} onChange={() => {}} />
      <UI.DatePicker label="日期" value={null} onChange={() => {}} />
      <UI.SegmentedControl label="顯示" options={options} value="a" onChange={() => {}} />
      <UI.DataTable
        urlSync={false}
        search={{}}
        rows={[{ id: '1', name: '甲' }]}
        columns={[{ key: 'name', label: '名稱' }]}
        action={<UI.Button variant="primary">新增</UI.Button>}
      />
    </div>,
  );
  await new Promise((r) => setTimeout(r, 100));
  const all = container.querySelectorAll<HTMLElement>('.ui-btn, .ui-iconbtn, .ui-input, .ui-select-trigger, .ui-ms, .ui-datefield, .ui-seg, .ui-dt-tool');
  const seen = [...all].filter((el) => el.offsetHeight > 0).map((el) => `${el.className} ${el.offsetHeight}`);
  for (const cls of ['ui-btn', 'ui-input', 'ui-select-trigger', 'ui-ms', 'ui-datefield', 'ui-seg'])
    expect(seen.some((s) => s.split(' ').includes(cls))).toBe(true);
  expect(seen.filter((s) => !s.endsWith(' 40'))).toEqual([]);
});

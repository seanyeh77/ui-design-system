import { expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { Button, Card, DataTable, Grid, InfoLine, Page, Tabs } from '../../index';

test('padding: false keeps 16 px around the title and the DataTable tools; the table reaches the card edges', () => {
  const { container } = render(
    <div style={{ width: 900 }}>
      <Card title="每個程式的耗時" padding={false}>
        <DataTable label="每個程式的耗時" rows={[{ id: 1, name: 'ib_write_bw' }]} columns={[{ key: 'name', label: '程式' }]} />
      </Card>
    </div>,
  );
  const card = (container.querySelector('.ui-card') as HTMLElement).getBoundingClientRect();
  const title = (container.querySelector('.ui-card-title') as HTMLElement).getBoundingClientRect();
  const head = container.querySelector('.ui-card-head') as HTMLElement;
  expect(title.left - card.left).toBe(16);
  expect(getComputedStyle(head).paddingTop).toBe('16px');
  const tools = container.querySelector('.ui-dt-tools') as HTMLElement;
  const first = (tools.firstElementChild as HTMLElement).getBoundingClientRect();
  const last = (tools.lastElementChild as HTMLElement).getBoundingClientRect();
  expect(first.left - card.left).toBe(16);
  expect(card.right - last.right).toBe(16);
  const scroll = container.querySelector('.ui-dt-scroll') as HTMLElement;
  expect(scroll.getBoundingClientRect().left).toBe(card.left);
  expect(getComputedStyle(scroll).borderLeftWidth).toBe('0px');
});

test('actions without a title: no spacer, the actions sit at the right edge like beside a title', () => {
  const { container } = render(
    <div style={{ width: 600 }}>
      <Card actions={<button type="button">新增</button>}>內容</Card>
      <Card title="專案" actions={<button type="button">新增</button>}>
        內容
      </Card>
    </div>,
  );
  const [lone, titled] = [...container.querySelectorAll<HTMLElement>('.ui-card')];
  const head = lone.querySelector('.ui-card-head') as HTMLElement;
  expect(head.children.length).toBe(1);
  const right = (card: HTMLElement) =>
    card.getBoundingClientRect().right - (card.querySelector('.ui-card-actions') as HTMLElement).getBoundingClientRect().right;
  expect(right(lone)).toBe(16);
  expect(right(titled)).toBe(16);
});

test('padding: false: the summary tabs keep 16 px from the card edges as a margin, their track inside it', () => {
  const { container } = render(
    <div style={{ width: 900 }}>
      <Card title="項目" padding={false}>
        <DataTable
          label="項目"
          urlSync={false}
          rows={[
            { id: 1, name: 'a', s: 'done' },
            { id: 2, name: 'b', s: 'fail' },
          ]}
          columns={[
            { key: 'name', label: '名稱' },
            { key: 's', label: '狀態' },
          ]}
          summary={{
            key: 's',
            items: [
              { value: 'fail', label: '失敗' },
              { value: 'done', label: '完成' },
            ],
          }}
        />
      </Card>
    </div>,
  );
  const card = (container.querySelector('.ui-card') as HTMLElement).getBoundingClientRect();
  const sum = container.querySelector('.ui-dt-summary') as HTMLElement;
  expect(sum.getBoundingClientRect().left - card.left).toBe(16);
  expect(getComputedStyle(sum).paddingLeft).toBe('4px');
});

test('Card: actions that do not fit beside 8 characters of title move under it; the title is not cut to 「訂..」', () => {
  const { container } = render(
    <div style={{ width: 320 }}>
      <Card
        title="訂單明細與出貨紀錄"
        actions={
          <>
            <button type="button" style={{ width: 96, height: 40 }}>
              匯出
            </button>
            <button type="button" style={{ width: 96, height: 40 }}>
              列印
            </button>
          </>
        }
      >
        內容
      </Card>
    </div>,
  );
  const title = container.querySelector('.ui-card-title') as HTMLElement;
  const actions = container.querySelector('.ui-card-actions') as HTMLElement;
  expect(title.scrollWidth).toBeLessThanOrEqual(title.clientWidth);
  expect(actions.getBoundingClientRect().top).toBeGreaterThanOrEqual(title.getBoundingClientRect().bottom);
  expect(Math.round(actions.getBoundingClientRect().right)).toBe(
    Math.round((container.querySelector('.ui-card') as HTMLElement).getBoundingClientRect().right - 16),
  );
});

test('href: the whole card is one link named by the title; a button in it works alone', async () => {
  const go = vi.fn((e: React.MouseEvent) => e.preventDefault());
  const more = vi.fn();
  const { container } = render(
    <div style={{ width: 320 }}>
      <Card title="Docker 入門" href="/courses/docker" onClick={go} footer={<Button onClick={more}>繼續</Button>}>
        從執行第一個容器開始。
      </Card>
    </div>,
  );
  const link = screen.getByRole('link', { name: 'Docker 入門' });
  expect(link.getAttribute('href')).toBe('/courses/docker');
  const card = (container.querySelector('.ui-card') as HTMLElement).getBoundingClientRect();
  const at = (x: number, y: number) => document.elementFromPoint(card.left + x, card.top + y);
  // The corners, the title and the text all belong to the link.
  for (const [x, y] of [
    [14, 14],
    [card.width - 14, 14],
    [40, 34],
    [40, 76],
    [14, card.height - 14],
  ])
    expect(at(x, y), `${x},${y}`).toBe(link);
  const button = screen.getByRole('button', { name: '繼續' });
  const b = button.getBoundingClientRect();
  expect(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)).toBe(button);
  const user = userEvent.setup();
  await user.click(button);
  expect([more.mock.calls.length, go.mock.calls.length]).toEqual([1, 0]);
  await user.click(link);
  expect([more.mock.calls.length, go.mock.calls.length]).toEqual([1, 1]);
});

test('footer: the facts are level in a row where only one card has a small button', async () => {
  await page.viewport(1280, 800);
  const { container } = render(
    <Grid columns={2}>
      <Card title="Docker 入門" footer={<InfoLine items={['5 關']} />}>
        說明
      </Card>
      <Card
        title="SSH 基礎"
        footer={
          <>
            <InfoLine items={['2 關']} />
            <Button size="small">繼續</Button>
          </>
        }
      >
        說明
      </Card>
    </Grid>,
  );
  const [a, b] = [...container.querySelectorAll('.ui-infoline')].map((el) => el.getBoundingClientRect().top);
  expect(Math.abs(a - b)).toBeLessThanOrEqual(1);
});

test('padding: false: the title, the tabs, the tools and the first column start at one place at every density', () => {
  const { container } = render(
    <div style={{ width: 900 }}>
      <Page>
        <Card title="流程" padding={false}>
          <Tabs
            value="a"
            items={[
              { id: 'a', label: '總覽' },
              { id: 'b', label: '檔案' },
            ]}
          />
          <DataTable label="流程" rows={[{ id: 1, name: 'ib_write_bw' }]} columns={[{ key: 'name', label: '程式' }]} />
        </Card>
      </Page>
    </div>,
  );
  const box = (sel: string) => (container.querySelector(sel) as HTMLElement).getBoundingClientRect();
  const textLeft = (sel: string) => {
    const range = document.createRange();
    range.selectNodeContents(container.querySelector(sel) as HTMLElement);
    return range.getBoundingClientRect().left;
  };
  const root = document.documentElement;
  const before = root.getAttribute('data-density');
  try {
    for (const density of ['compact', 'standard', 'comfortable']) {
      root.setAttribute('data-density', density);
      const left = box('.ui-card').left;
      expect([textLeft('.ui-card-title'), textLeft('.ui-tab'), box('.ui-dt-tools > *').left].map((x) => Math.round(x - left))).toEqual([16, 16, 16]);
      // The baseline reaches both edges, and the tools do not touch it.
      expect(box('.ui-tabs').width).toBe(box('.ui-card').width);
      expect(box('.ui-dt-tools').top - box('.ui-tabs').bottom).toBe(16);
    }
  } finally {
    if (before) root.setAttribute('data-density', before);
    else root.removeAttribute('data-density');
  }
});

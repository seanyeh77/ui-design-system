import { afterEach, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render, screen } from '@testing-library/react';
import { AppShell, Badge, PageHeader, TextField } from '../../index';

afterEach(async () => {
  await page.viewport(1280, 800);
});

const props = {
  title: '訂單 #1024',
  status: <Badge status="doing">出貨中</Badge>,
  meta: '建立於 2026/11/04（三）',
  primary: { label: '出貨', onClick: () => {} },
  actions: [{ label: '編輯', onClick: () => {} }],
  more: [{ label: '封存', onSelect: () => {} }],
};

test('PageHeader: one h1, the status beside the facts, one primary, outline actions and ⋯', async () => {
  await page.viewport(1280, 800);
  render(<PageHeader {...props} />);
  expect(screen.getByRole('heading', { level: 1, name: '訂單 #1024' })).toBeTruthy();
  expect(screen.getByRole('button', { name: '出貨' }).className).toContain('ui-btn-primary');
  expect(screen.getByRole('button', { name: '編輯' })).toBeTruthy();
  expect(screen.getByRole('button', { name: '更多操作' })).toBeTruthy();
  const meta = document.querySelector('.ui-pagehead-meta') as HTMLElement;
  expect(getComputedStyle(meta.querySelector('.ui-badge') as Element).fontSize).toBe(getComputedStyle(meta).fontSize);
});

test('PageHeader: on a phone the outline actions fold into ⋯; the primary stays', async () => {
  await page.viewport(390, 800);
  render(<PageHeader {...props} />);
  expect(screen.queryByRole('button', { name: '編輯' })).toBeNull();
  expect(screen.getByRole('button', { name: '出貨' })).toBeTruthy();
  expect(screen.getByRole('button', { name: '更多操作' })).toBeTruthy();
});

test('PageHeader: a title next to an AppShell title warns; without a title there is no heading', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  render(
    <AppShell nav={[{ items: [{ id: 'a', label: '訂單', icon: 'house' }] }]} value="a" onNavigate={() => {}} title="訂單">
      <PageHeader title="訂單 #1024" />
    </AppShell>,
  );
  expect(warn.mock.calls.some((c) => String(c[0]).includes('PageHeader: the page title shows twice'))).toBe(true);
  warn.mockRestore();
  const { container } = render(<PageHeader status={<Badge status="done" />} />);
  expect(container.querySelector('h1')).toBeNull();
});

test('meta: a list joins with a drawn dot (a hidden 「，」), tight after a full-width 「）」; text gets the date spacing', () => {
  const { unmount } = render(<PageHeader title="訂單" meta={['建立於 2026/11/04（三）', '負責窗口 王小明', '台北']} />);
  const facts = document.querySelector('.ui-pagehead-facts') as HTMLElement;
  expect(facts.textContent).toBe('建立於 2026/11/04（三），負責窗口 王小明，台北');
  const dots = [...facts.querySelectorAll('.ui-sepdot')];
  expect(dots.length).toBe(2);
  expect(dots.map((d) => d.classList.contains('is-tight'))).toEqual([true, false]);
  expect(dots.map((d) => d.querySelector('.ui-visually-hidden')?.textContent)).toEqual(['，', '，']);
  unmount();
  render(<PageHeader title="訂單" meta="更新於 2026/11/04（三） 13:00，負責窗口 王小明" />);
  expect(document.querySelector('.ui-pagehead-facts')?.textContent).toBe('更新於 2026/11/04（三）13:00，負責窗口 王小明');
});

test('PageHeader: on a phone the primary shares a row with the status, and disabling it moves nothing', async () => {
  await page.viewport(390, 800);
  const header = (changes: number) => (
    <PageHeader
      title="用 Docker Compose 部署一個有資料庫的網站"
      status={<span>{changes ? `${changes} 項還沒更新` : '已是最新'}</span>}
      primary={{ label: '更新', disabled: !changes }}
      more={[{ label: '刪除' }]}
    />
  );
  const { container, rerender } = render(header(0));
  const rect = (sel: string) => (container.querySelector(sel) as Element).getBoundingClientRect();
  const button = screen.getByRole('button', { name: '更新' }).getBoundingClientRect();
  const status = rect('.ui-pagehead-status');
  expect(Math.abs((status.top + status.bottom) / 2 - (button.top + button.bottom) / 2)).toBeLessThan(2);
  expect(button.top).toBeGreaterThanOrEqual(rect('.ui-pagehead-title').bottom);
  const before = rect('.ui-pagehead').height;
  rerender(header(3));
  expect(rect('.ui-pagehead').height).toBe(before);
  // Two lines of title, then 「…」; without a status the button stays beside the first line.
  rerender(<PageHeader title={'用 Docker Compose 部署一個有資料庫的網站'.repeat(3)} primary={{ label: '更新' }} />);
  expect(rect('.ui-pagehead').height).toBe(72);
  expect(screen.getByRole('button', { name: '更新' }).getBoundingClientRect().top).toBe(rect('.ui-pagehead').top);
  rerender(<PageHeader title="第一個容器" primary={{ label: '更新' }} />);
  expect(rect('.ui-pagehead').height).toBe(40);
});

test('PageHeader sticky: a bar over the content once the actions are scrolled out; nothing moves; a change leads to its field', async () => {
  await page.viewport(390, 700);
  const publish = vi.fn();
  const { container } = render(
    <AppShell nav={[{ items: [{ id: 'a', label: '課程', icon: 'house' }] }]} value="a" onNavigate={() => {}} title="課程管理">
      <PageHeader
        sticky
        status={<Badge tone="warning">1 項還沒更新</Badge>}
        changes={[{ label: '欄位 15', from: '30 分鐘', to: '20 分鐘', name: 'f15' }, { label: '標籤' }]}
        primary={{ label: '更新', onClick: publish }}
      />
      {Array.from({ length: 30 }, (_, i) => (
        <TextField key={i} label={`欄位 ${i}`} name={`f${i}`} />
      ))}
    </AppShell>,
  );
  const main = container.querySelector('.ui-shell-main') as HTMLElement;
  const bar = () => container.querySelector<HTMLElement>('.ui-pagehead-bar');
  expect(bar()).toBeNull();
  const height = main.scrollHeight;
  main.scrollTop = 600;
  await vi.waitFor(() => expect(bar()).not.toBeNull());
  expect(main.scrollHeight).toBe(height);
  expect(main.scrollTop).toBe(600);
  // The top bar hides on the way down: the bar takes its place, as wide as the page.
  await vi.waitFor(() => expect(bar()?.getBoundingClientRect().top).toBe(main.getBoundingClientRect().top));
  expect(bar()?.getBoundingClientRect().width).toBe(main.clientWidth);
  const inBar = [...(bar() as HTMLElement).querySelectorAll('button')];
  inBar.find((b) => b.textContent === '更新')?.click();
  expect(publish).toHaveBeenCalledOnce();
  inBar.find((b) => b.textContent?.includes('還沒更新'))?.click();
  const item = await screen.findByRole('button', { name: /欄位 15/ });
  expect(item.textContent).toBe('欄位 1530 分鐘 改成 20 分鐘');
  item.click();
  await vi.waitFor(() => expect((document.activeElement as HTMLInputElement).name).toBe('f15'));
  const field = (document.activeElement as HTMLElement).getBoundingClientRect();
  expect(field.top).toBeGreaterThan(120);
  expect(field.bottom).toBeLessThan(700);
  await new Promise((r) => setTimeout(r, 300));
  expect((document.activeElement as HTMLInputElement).name).toBe('f15');
  main.scrollTop = 0;
  await vi.waitFor(() => expect(bar()).toBeNull());
});

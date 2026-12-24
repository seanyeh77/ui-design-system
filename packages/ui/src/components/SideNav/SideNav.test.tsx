import { expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render, screen, within } from '@testing-library/react';
import { SearchField, SideNav, type NavItem } from '../../index';

const SECTIONS = [
  {
    items: [
      { id: 'home', label: '首頁', icon: 'house' as const },
      { id: 'runs', label: '執行紀錄', icon: 'list' as const },
    ],
  },
];

test('Focus: every control reached by Tab in a SideNav and a SearchField shows a focus ring', async () => {
  const { container } = render(
    <>
      <SideNav sections={SECTIONS} value="home" onCollapsedChange={() => {}} />
      <SearchField value="api" onChange={() => {}} />
      <button type="button" className="ui-link-btn">
        重看導覽
      </button>
    </>,
  );
  const stops = container.querySelectorAll('button, input').length;
  const seen: string[] = [];
  const bare: string[] = [];
  (document.activeElement as HTMLElement | null)?.blur();
  for (let i = 0; i < stops; i++) {
    await userEvent.keyboard('{Tab}');
    const el = document.activeElement as HTMLElement;
    if (!container.contains(el)) break;
    const name = el.getAttribute('aria-label') || el.textContent || el.className;
    seen.push(name);
    const cs = getComputedStyle(el);
    if (cs.boxShadow === 'none' && (cs.outlineStyle === 'none' || cs.outlineWidth === '0px')) bare.push(name);
  }
  expect(seen).toEqual(expect.arrayContaining(['收合側邊欄', '清除搜尋', '重看導覽']));
  expect(bare).toEqual([]);
});

test('SideNav: the collapse button names itself with a Tooltip on the right, not a native title', async () => {
  const { container } = render(<SideNav sections={SECTIONS} value="home" onCollapsedChange={() => {}} />);
  const btn = container.querySelector('.ui-nav-collapse') as HTMLElement;
  expect(container.querySelector('.ui-nav-collapse[title]')).toBeNull();
  btn.focus();
  await userEvent.hover(btn);
  await expect.poll(() => document.querySelector('.ui-tooltip')?.textContent).toBe('收合側邊欄');
  expect(document.querySelector('.ui-tooltip')?.getAttribute('data-side')).toBe('right');
});

test('SideNav: the collapse icon sits on the same vertical line as the item icons, open and collapsed', async () => {
  for (const collapsed of [false, true]) {
    const { container, unmount } = render(
      <div style={{ height: 600, display: 'flex' }}>
        <SideNav sections={SECTIONS} value="home" collapsed={collapsed} onCollapsedChange={() => {}} />
      </div>,
    );
    const centre = (el: Element) => {
      const r = el.getBoundingClientRect();
      return r.left + r.width / 2;
    };
    const item = centre(container.querySelector('.ui-nav-icon') as Element);
    const icons = Array.from(container.querySelectorAll('.ui-nav-collapse .ui-icon'));
    expect(icons).toHaveLength(1);
    for (const icon of icons) {
      expect(Math.abs(centre(icon) - item)).toBeLessThan(0.6);
      expect(icon.getBoundingClientRect().width).toBe(22);
    }
    unmount();
  }
});

test('SideNav: onCollapsedChange gets the state to set; overlay always asks to expand; it is the only button there', async () => {
  const onCollapsedChange = vi.fn();
  const a = render(<SideNav sections={SECTIONS} value="home" collapsed onCollapsedChange={onCollapsedChange} />);
  screen.getByRole('button', { name: '展開側邊欄' }).click();
  expect(onCollapsedChange).toHaveBeenLastCalledWith(false);
  a.unmount();
  // Open over the content (AppShell's strip): the one button keeps it open beside the content.
  const b = render(<SideNav sections={SECTIONS} value="home" overlay onCollapsedChange={onCollapsedChange} />);
  expect(screen.queryByRole('button', { name: '收合側邊欄' })).toBeNull();
  screen.getByRole('button', { name: '展開側邊欄' }).click();
  expect(onCollapsedChange).toHaveBeenLastCalledWith(false);
  expect(b.container.querySelectorAll('.ui-nav-collapse')).toHaveLength(1);
});

test('the selected page has a ground of its own, darker than hover, and collapsed icons name their page on hover and focus', async () => {
  const items: NavItem[] = [
    { id: 'home', label: '總覽', icon: 'house' },
    { id: 'jobs', label: '評測工作', icon: 'list' },
  ];
  render(<SideNav sections={[{ items }]} value="jobs" collapsed />);
  const sel = screen.getByRole('button', { name: '評測工作' });
  const other = screen.getByRole('button', { name: '總覽' });
  const bg = (el: Element) => getComputedStyle(el).backgroundColor;
  expect(bg(sel)).not.toBe(bg(other));
  expect(bg(sel)).not.toBe('rgba(0, 0, 0, 0)');
  const tip = other.nextElementSibling as HTMLElement;
  expect(tip.textContent).toBe('總覽');
  await userEvent.hover(other);
  await expect.poll(() => getComputedStyle(tip).opacity).toBe('1');
});

test('account: avatar, name and role at the foot; its menu opens upward; collapsed, the avatar alone named by a tip', async () => {
  const onLogout = vi.fn();
  const items: NavItem[] = [{ id: 'home', label: '總覽', icon: 'house' }];
  const account = { name: '王小明', role: '助教', items: [{ label: '帳號' }, { label: '登出', onSelect: onLogout }] };
  const { rerender } = render(
    <div style={{ height: 500, display: 'flex' }}>
      <SideNav sections={[{ items }]} value="home" account={account} />
    </div>,
  );
  const btn = screen.getByRole('button', { name: '王小明，助教 的帳號選單' });
  expect(btn.textContent).toContain('王小明');
  expect(btn.textContent).toContain('助教');
  // Its own spacing, not Menu's: 10 px between the avatar and the name, and the avatar 10 px in.
  const av = btn.querySelector('.ui-nav-avatar') as HTMLElement;
  const who = btn.querySelector('.ui-nav-who') as HTMLElement;
  expect(Math.round(who.getBoundingClientRect().left - av.getBoundingClientRect().right)).toBe(10);
  expect(Math.round(av.getBoundingClientRect().left - btn.getBoundingClientRect().left)).toBe(10);
  await userEvent.click(btn);
  const menu = await screen.findByRole('menu');
  expect(menu.getBoundingClientRect().bottom).toBeLessThanOrEqual(btn.getBoundingClientRect().top + 1);
  await userEvent.click(screen.getByRole('menuitem', { name: '登出' }));
  expect(onLogout).toHaveBeenCalled();
  rerender(
    <div style={{ height: 500, display: 'flex' }}>
      <SideNav sections={[{ items }]} value="home" account={account} collapsed />
    </div>,
  );
  const small = screen.getByRole('button', { name: '王小明，助教 的帳號選單' });
  expect(small.textContent).toBe('王');
  const tip = small.parentElement?.querySelector('.ui-nav-tip') as HTMLElement;
  expect(tip.textContent).toBe('王小明');
  await userEvent.hover(small);
  await expect.poll(() => getComputedStyle(tip).opacity).toBe('1');
});

test('a named group: its name over the items, the same height collapsed, where a line stands for it', () => {
  const sections = [
    { items: [{ id: 'a', label: '帳戶', icon: 'house' as const }] },
    { title: '管理', items: [{ id: 'b', label: '設定', icon: 'gear' as const }] },
  ];
  const { rerender } = render(<SideNav sections={sections} value="a" />);
  const group = screen.getByRole('group', { name: '管理' });
  expect(within(group).getByRole('button', { name: '設定' })).toBeTruthy();
  expect(within(group).getByText('管理')).toBeTruthy();
  expect(screen.queryByRole('separator')).toBeNull();
  const top = () => screen.getByRole('button', { name: '設定' }).getBoundingClientRect().top;
  const open = top();
  rerender(<SideNav sections={sections} value="a" collapsed />);
  expect(top()).toBe(open);
  expect(screen.getByRole('group', { name: '管理' })).toBeTruthy();
  expect(screen.queryByText('管理')).toBeNull();
});

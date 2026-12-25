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

test('collapsed, everything stands in the middle of the strip: the same room left and right', async () => {
  const { container } = render(
    <div style={{ height: 600, display: 'flex' }}>
      <SideNav
        sections={SECTIONS}
        value="home"
        collapsed
        onCollapsedChange={() => {}}
        brand="專案中心"
        account={{ name: '王小明', items: [{ label: '登出' }] }}
      />
    </div>,
  );
  const side = container.querySelector('.ui-sidenav') as HTMLElement;
  const from = side.getBoundingClientRect().left;
  for (const sel of ['.ui-nav-mark', '.ui-nav-item.is-selected', '.ui-nav-icon', '.ui-nav-avatar', '.ui-nav-collapse .ui-icon']) {
    const r = (container.querySelector(sel) as Element).getBoundingClientRect();
    // clientWidth: without the border on the right.
    expect(r.left - from, sel).toBeCloseTo(from + side.clientWidth - r.right, 0);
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
  // Its own spacing, not Menu's: the avatar centred on the icons above, the name in line with theirs.
  const av = btn.querySelector('.ui-nav-avatar') as HTMLElement;
  const who = btn.querySelector('.ui-nav-who') as HTMLElement;
  expect(Math.round(who.getBoundingClientRect().left - av.getBoundingClientRect().right)).toBe(7);
  expect(Math.round(av.getBoundingClientRect().left - btn.getBoundingClientRect().left)).toBe(5);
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
  expect(small.querySelector('.ui-nav-avatar')?.textContent).toBe('王');
  await expect.poll(() => getComputedStyle(small.querySelector('.ui-nav-who') as Element).visibility).toBe('hidden');
  const tip = small.parentElement?.querySelector('.ui-nav-tip') as HTMLElement;
  expect(tip.textContent).toBe('王小明');
  await userEvent.hover(small);
  await expect.poll(() => getComputedStyle(tip).opacity).toBe('1');
});

test('a named group: its name over the items, the same height collapsed, where a line stands for it', async () => {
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
  await expect.poll(() => getComputedStyle(screen.getByText('管理')).visibility).toBe('hidden');
});

const TREE = [
  {
    items: [
      {
        id: 'dns',
        label: 'DNS',
        icon: 'house' as const,
        children: [
          { id: 'records', label: '紀錄' },
          { id: 'dnsset', label: '設定' },
        ],
      },
      { id: 'mail', label: '信箱', icon: 'list' as const, children: [{ id: 'rules', label: '規則' }] },
    ],
  },
];

test('children: collapsing the sidebar folds the open lists away step by step; opening brings back only those that were open', async () => {
  const box = (collapsed: boolean) => (
    <div style={{ height: 500, display: 'flex' }}>
      <SideNav sections={TREE} value="records" collapsed={collapsed} onCollapsedChange={() => {}} />
    </div>
  );
  const { container, rerender } = render(box(false));
  const [dns, mail] = [...container.querySelectorAll<HTMLElement>('.ui-nav-sub')];
  const h = (el?: HTMLElement) => el?.getBoundingClientRect().height ?? -1;
  // The names line up with the parent's, the line with the middle of its icon.
  const left = (t: string) => screen.getByText(t).getBoundingClientRect().left;
  expect(Math.abs(left('紀錄') - left('DNS'))).toBeLessThan(1);
  const full = h(dns);
  expect(full).toBeGreaterThan(80);
  await userEvent.click(screen.getByRole('button', { name: '信箱' }));
  expect(screen.getByRole('button', { name: '信箱' }).getAttribute('aria-expanded')).toBe('false');
  await expect.poll(() => h(mail)).toBe(0);
  expect(screen.queryByRole('button', { name: '規則' })).toBeNull();

  const seen: number[] = [];
  const watch = async (collapsed: boolean) => {
    seen.length = 0;
    rerender(box(collapsed));
    const end = performance.now() + 600;
    while (performance.now() < end) {
      seen.push(h(dns));
      await new Promise((r) => requestAnimationFrame(r));
    }
  };
  await watch(true);
  expect(seen.some((v) => v > 2 && v < full - 2)).toBe(true);
  expect(h(dns)).toBe(0);
  expect(screen.queryByRole('button', { name: '紀錄' })).toBeNull();
  // Folded away, the page marks its parent, and only that one is the current page.
  expect(container.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  expect(screen.getByRole('button', { name: 'DNS' }).getAttribute('aria-current')).toBe('page');
  await watch(false);
  expect(seen.some((v) => v > 2 && v < full - 2)).toBe(true);
  expect(h(dns)).toBe(full);
  expect(h(mail)).toBe(0);
  expect(screen.getByRole('button', { name: '紀錄' }).getAttribute('aria-current')).toBe('page');
});

test('children: with a storageKey the closed lists stay closed on the next visit', async () => {
  localStorage.removeItem('t-nav');
  const nav = <SideNav sections={TREE} value="records" storageKey="t-nav" />;
  const a = render(nav);
  await userEvent.click(screen.getByRole('button', { name: '信箱' }));
  a.unmount();
  render(nav);
  expect(screen.getByRole('button', { name: '信箱' }).getAttribute('aria-expanded')).toBe('false');
  expect(screen.getByRole('button', { name: 'DNS' }).getAttribute('aria-expanded')).toBe('true');
  localStorage.removeItem('t-nav');
});

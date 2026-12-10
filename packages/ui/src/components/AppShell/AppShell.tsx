import * as React from 'react';
import { SideNav, type NavAccount, type NavBrand, type NavItem, type NavSection } from '../SideNav/SideNav';
import { TopBar } from '../TopBar/TopBar';
import { MobileTabBar, type MobileTab } from '../MobileTabBar/MobileTabBar';
import { Drawer } from '../Drawer/Drawer';
import { AutoToaster } from '../Toast/Toast';
import { tr } from '../../i18n';
import type { BreadcrumbItem } from '../Breadcrumb/Breadcrumb';
import { cx, useMedia, useNarrow } from '../../internal/util';
import { asText, useStored } from '../../internal/stored';
import { devWarn } from '../../internal/dev';
import { ensureAnnouncer } from '../../announce';
import { focusMain, installFocusMain } from '../../internal/focusMain';
import { ShellTitle } from '../../internal/shell';
import { includeIcons } from '../../icons/store';
import phDotsThree from '../../icons/ph/dots-three';

includeIcons(phDotsThree);

export interface AppShellProps {
  /** Sidebar groups. On phones, top-level items with an icon become bottom tabs; pages they cannot reach go under 「更多」. */
  nav: NavSection[];
  /** Id of the current page. */
  value: string;
  /** Called with the id of the nav item the person picks. */
  onNavigate: (id: string) => void;
  /** The product at the top of the sidebar: { mark, name, href } (see SideNav's NavBrand). Collapsed it shows the mark
   *  alone, a link named by `name`; open, the name fades in beside it. Plain text gets its first character as
   *  the mark. */
  brand?: React.ReactNode | NavBrand;
  /** The page title, shown once in the top bar. Leave it out when the page has its own title (PageHeader with
   *  `title` on a detail page); never both. */
  title?: string;
  /** Right after the title in the top bar, small and muted (12 px, ink-muted), e.g. a Tag 「示範資料」 with the info icon. */
  tags?: React.ReactNode;
  /** @deprecated A breadcrumb goes at the top of the content: put `<Breadcrumb items={…} />` first in the page. */
  breadcrumb?: BreadcrumbItem[];
  /** Opens search (CommandPalette). */
  onSearch?: () => void;
  /** Right side of the top bar: NotificationBell, ProjectSwitcher. */
  actions?: React.ReactNode;
  /** The signed-in person (SideNav's account): at the foot of the sidebar, and of the navigation drawer on tablets
   *  and phones. */
  account?: NavAccount;
  /** The page: Cards and sections, 32 px apart. */
  children: React.ReactNode;
  /** Labels under the phone tab bar's icons (MobileTabBar labels). Default true. */
  tabLabels?: boolean;
  /** Desktop: whether the sidebar starts expanded (208 px beside the content) until the reader uses the button at
   *  its bottom left; their choice is kept in the browser. Default false: a 72 px strip of icons that opens to 208 px
   *  over the content while the pointer or the keyboard focus is on it. */
  defaultExpanded?: boolean;
  /** @deprecated Use `defaultExpanded`. */
  defaultPinned?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

const EXPANDED_KEY = 'ui-nav-expanded';
// Kept from the pin button: read once, for someone who has not used the one button yet.
const COLLAPSE_KEY = 'ui-nav-collapsed';
const PIN_KEY = 'ui-nav-pinned';
/** Pointer on the strip this long before it opens (passing over it on the way to the browser's edge does not). */
const OPEN_DELAY = 100;
/** Pointer away this long before it hides again (a slip off the edge does not). */
const CLOSE_DELAY = 300;

export { focusMain };
const MORE = '\u0000more';

/** The dashboard frame: sidebar (240 px, 72 px collapsed) above 1024 px, a drawer from the top bar's menu button from
 *  600 to 1024 px, and bottom tabs on phones.
 *  The top bar hides while scrolling down and returns when scrolling up. */
export function AppShell({
  nav,
  value,
  onNavigate,
  brand,
  account,
  title,
  tags,
  breadcrumb,
  onSearch,
  actions,
  children,
  tabLabels,
  defaultExpanded,
  defaultPinned,
  className,
}: AppShellProps) {
  devWarn(
    breadcrumb,
    'AppShell',
    '`breadcrumb` is deprecated: in the top bar it repeats the page title. Put <Breadcrumb items={…} /> first in the page content instead.',
  );
  devWarn(defaultPinned !== undefined, 'AppShell', '`defaultPinned` is deprecated: the pin button is gone. Pass defaultExpanded instead.');
  const phone = useNarrow();
  // 600 to 1024 px (tablets, narrow windows, a 1024 px tablet in landscape included): no sidebar; the top bar's menu
  // button opens the whole nav in a drawer. 1024 px is the navigation's own edge, separate from the page-layout
  // breakpoint bp-desktop (960 px).
  const tablet = useMedia('(min-width: 600px) and (max-width: 1024px)');
  // Stored choices: the same on the server and the first render in the browser (none stored), then the stored ones.
  const [storedExpanded, setStoredExpanded] = useStored<string | null>(EXPANDED_KEY, asText, null);
  const [storedCollapsed] = useStored<string | null>(COLLAPSE_KEY, asText, null);
  const [storedPin] = useStored<string | null>(PIN_KEY, asText, null);
  // Expanded: the sidebar sits beside the content (208 px). Collapsed: a 72 px strip of icons that opens over the
  // content. Before the one button: pinned and open counts as expanded; unpinned, or pinned and collapsed, as collapsed.
  const fromPin = storedPin === '0' ? false : storedPin === '1' || storedCollapsed != null ? storedCollapsed !== '1' : null;
  const expanded = storedExpanded != null ? storedExpanded === '1' : (fromPin ?? defaultExpanded ?? defaultPinned ?? false);
  React.useEffect(installFocusMain, []);
  const [open, setOpen] = React.useState(false);
  const openTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const closeTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  // Just collapsed with the pointer still on the sidebar: the strip opens again only once the pointer has left it.
  const quiet = React.useRef(false);
  const later = (show: boolean) => {
    if (show && quiet.current) return;
    clearTimeout(openTimer.current);
    clearTimeout(closeTimer.current);
    if (show) openTimer.current = setTimeout(() => setOpen(true), OPEN_DELAY);
    // Not while the account menu is open: it is outside the strip (in a portal), and closing the strip would pull its
    // button away from under the menu.
    else closeTimer.current = setTimeout(() => !document.querySelector('.ui-shell-rail .ui-nav-acct[data-popup-open]') && setOpen(false), CLOSE_DELAY);
  };
  React.useEffect(
    () => () => {
      clearTimeout(openTimer.current);
      clearTimeout(closeTimer.current);
    },
    [],
  );
  // The button keeps its focus across the switch (the sidebar moves in or out of the strip).
  const refocus = React.useRef(false);
  const moving = React.useRef(false);
  const shellRef = React.useRef<HTMLDivElement>(null);
  const setExpanded = (next: boolean) => {
    clearTimeout(openTimer.current);
    clearTimeout(closeTimer.current);
    refocus.current = document.activeElement?.closest('.ui-nav-foot') != null;
    quiet.current = !next;
    setStoredExpanded(next ? '1' : '0');
    setOpen(false);
  };
  React.useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    // Moved there, not Tabbed in: the strip stays shut (it opens when the focus moves on or the pointer rests on it).
    moving.current = true;
    shellRef.current?.querySelector<HTMLElement>('.ui-nav-foot .ui-nav-collapse')?.focus();
    moving.current = false;
  }, [expanded]);
  const top = nav.flatMap((s) => s.items);
  const parentOf = (id: string) => top.find((it) => it.children?.some((c) => c.id === id));
  // Phones: top-level items with an icon become tabs (a group opens its first page).
  // When some page is not reachable that way, the last tab becomes 「更多」 and opens the whole nav.
  const withIcon = top.filter((it): it is NavItem & { icon: NonNullable<NavItem['icon']> } => !!it.icon);
  const unreachable = top.some((it) => !it.icon || (it.children?.length ?? 0) > 1) || withIcon.length > 5;
  const tabs: MobileTab[] = withIcon.slice(0, unreachable ? 4 : 5).map((it) => ({ id: it.id, label: it.label, icon: it.icon }));
  if (unreachable) tabs.push({ id: MORE, label: tr('更多'), icon: 'dots-three' });
  const [moreOpen, setMoreOpen] = React.useState(false);
  // Widened past the drawer's layouts (to a desktop with the sidebar): closed, so it does not pop up again when the
  // window narrows later.
  if (moreOpen && !phone && !tablet) setMoreOpen(false);
  devWarn(phone && withIcon.length < 2, 'AppShell', 'phones show the top-level nav items as bottom tabs; give at least 2 of them an icon.');
  const current = parentOf(value)?.id ?? value;
  const tabValue = tabs.some((t) => t.id === current) ? current : MORE;
  const onTab = (id: string) => {
    if (id === MORE) return setMoreOpen(true);
    if (id === current) return;
    const item = top.find((it) => it.id === id);
    onNavigate(item?.children?.[0]?.id ?? id);
  };

  // Hide the top bar while scrolling down, show it again on the way up.
  const main = React.useRef<HTMLElement>(null);
  const [hidden, setHidden] = React.useState(false);
  React.useEffect(() => {
    const el = main.current;
    if (!el) return;
    let last = el.scrollTop;
    const onScroll = () => {
      const y = el.scrollTop;
      if (Math.abs(y - last) < 8) return;
      setHidden(y > last && y > 64);
      last = y;
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  React.useEffect(() => {
    ensureAnnouncer();
  }, []);
  const shellTitle = React.useMemo(() => ({ inShell: true, title: !!title }), [title]);
  // A page with its own title (PageHeader) and nothing else for the top bar: no empty 64 px strip. The bar stays
  // whenever it holds something (actions, search, tags, the tablet's menu button).
  const bare = !title && !tags && !actions && !onSearch && !breadcrumb?.length && !tablet;
  return (
    <div ref={shellRef} className={cx('ui-shell', phone && 'is-phone', bare && 'is-bare', className)}>
      {/* First stop for the keyboard: skips the navigation. */}
      <a
        className="ui-skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          focusMain();
        }}
      >
        {tr('跳到主要內容')}
      </a>
      {phone || tablet ? null : expanded ? (
        <SideNav sections={nav} value={value} onChange={onNavigate} brand={brand} account={account} onCollapsedChange={(c) => setExpanded(!c)} />
      ) : (
        // Collapsed: the strip keeps its 72 px in the layout; the sidebar inside opens over the content and closes
        // again when the pointer and the focus have left it, after a page is chosen, or on Esc.
        <div
          className={cx('ui-shell-rail', open && 'is-open')}
          onPointerEnter={(e) => e.pointerType === 'mouse' && later(true)}
          onPointerLeave={(e) => {
            if (e.pointerType !== 'mouse') return;
            quiet.current = false;
            later(false);
          }}
          onFocus={(e) => {
            if (moving.current || !(e.target as Element).matches(':focus-visible')) return;
            clearTimeout(closeTimer.current);
            setOpen(true);
          }}
          onBlur={(e) => {
            const to = e.relatedTarget as Element | null;
            // Focus into the account menu (a portal) keeps the strip open.
            if (!e.currentTarget.contains(to) && !to?.closest('[data-base-ui-portal]')) setOpen(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && open) {
              e.stopPropagation();
              setOpen(false);
            }
          }}
        >
          <SideNav
            sections={nav}
            value={value}
            onChange={(id) => {
              clearTimeout(openTimer.current);
              setOpen(false);
              onNavigate(id);
            }}
            brand={brand}
            account={account}
            collapsed={!open}
            overlay
            onCollapsedChange={(c) => setExpanded(!c)}
          />
        </div>
      )}
      <div className="ui-shell-body">
        {bare ? null : (
          <TopBar
            className={cx('ui-shell-top', hidden && 'is-hidden')}
            title={title}
            tags={tags}
            breadcrumb={breadcrumb}
            onSearch={onSearch ?? false}
            onMenu={tablet ? () => setMoreOpen(true) : undefined}
          >
            {actions}
          </TopBar>
        )}
        <main ref={main} id="main" className="ui-shell-main" tabIndex={-1}>
          <ShellTitle.Provider value={shellTitle}>{children}</ShellTitle.Provider>
        </main>
        {phone && tabs.length ? <MobileTabBar items={tabs} value={tabValue} onChange={onTab} labels={tabLabels} /> : null}
        {phone || tablet ? (
          <Drawer open={moreOpen} onOpenChange={setMoreOpen} title={tr('全部頁面')} side={tablet ? 'left' : 'right'} width={tablet ? 300 : undefined}>
            <SideNav
              className="ui-shell-allnav"
              sections={nav}
              value={value}
              account={account}
              onChange={(id) => {
                setMoreOpen(false);
                onNavigate(id);
              }}
            />
          </Drawer>
        ) : null}
        {/* toast() works on every AppShell page without setup; a page's own <Toaster /> takes over. */}
        <AutoToaster />
      </div>
    </div>
  );
}

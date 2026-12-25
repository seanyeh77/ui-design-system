import * as React from 'react';
import { tr } from '../../i18n';
import { Icon, IconOf, type IconSource } from '../../icons/Icon';
import { announce } from '../../announce';
import { cx } from '../../internal/util';
import { asIds, useStored } from '../../internal/stored';
import { devWarn } from '../../internal/dev';
import { Tooltip } from '../Tooltip/Tooltip';
import { Menu, type MenuItem } from '../Menu/Menu';
import { includeIcons } from '../../icons/store';
import phCaretRight from '../../icons/ph/caret-right';
import phSidebarSimple from '../../icons/ph/sidebar-simple';
import phCaretUp from '../../icons/ph/caret-up';

includeIcons(phCaretRight, phCaretUp, phSidebarSimple);

export interface NavItem {
  id: string;
  label: string;
  /** Top-level items have an icon; the selected one is filled. */
  icon?: IconSource;
  /** Second level, shown under the item along a line; an arrow at the right end opens and closes it. */
  children?: NavItem[];
}

export interface NavSection {
  /** The group's name above its items, 2 to 6 characters: 管理. Collapsed, a line in its place. Without it: a line
   *  between this group and the one before. */
  title?: string;
  items: NavItem[];
}

/** The product at the top of the sidebar. */
export interface NavBrand {
  /** Logo or colour block, at most 24 px: stays where it is, collapsed and open. Default: the first character of
   *  `name` in an accent square. */
  mark?: React.ReactNode;
  /** The product name: shown beside the mark when the sidebar is open, the link's name when collapsed. */
  name: string;
  /** Usually the home page. */
  href?: string;
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
}

const isBrand = (b: unknown): b is NavBrand =>
  !!b && typeof b === 'object' && !React.isValidElement(b) && !Array.isArray(b) && typeof (b as NavBrand).name === 'string';

function NavBrandRow({ brand, collapsed }: { brand: React.ReactNode | NavBrand; collapsed: boolean }) {
  const spec: NavBrand | null = isBrand(brand) ? brand : typeof brand === 'string' ? { name: brand } : null;
  devWarn(
    !spec && collapsed,
    'SideNav',
    'brand is an element, so the collapsed sidebar cannot tell which part is the logo and hides all of it. Pass brand={{ mark, name, href }}: collapsed shows mark, expanded adds the name.',
  );
  if (!spec) return <div className="ui-nav-brand">{collapsed ? null : (brand as React.ReactNode)}</div>;
  const inner = (
    <>
      <span className="ui-nav-mark" aria-hidden="true">
        {spec.mark ?? <span className="ui-nav-monogram">{Array.from(spec.name)[0]}</span>}
      </span>
      <span className="ui-nav-brand-name">{spec.name}</span>
    </>
  );
  // Collapsed, the name is invisible but the link keeps it as its label.
  const label = collapsed ? spec.name : undefined;
  return (
    <div className="ui-nav-brand has-mark">
      {spec.href ? (
        <a className="ui-nav-brand-link" href={spec.href} onClick={spec.onClick} aria-label={label}>
          {inner}
        </a>
      ) : spec.onClick ? (
        <button type="button" className="ui-nav-brand-link" onClick={spec.onClick} aria-label={label}>
          {inner}
        </button>
      ) : (
        <span className="ui-nav-brand-link" aria-label={label} role={label ? 'img' : undefined}>
          {inner}
        </span>
      )}
    </div>
  );
}

export interface SideNavProps {
  /** Groups, each with a name (`title`) or a line before it. */
  sections: NavSection[];
  /** Id of the current page. */
  value: string;
  /** Called with the id of the item the person picks. */
  onChange?: (id: string) => void;
  /** 63 px with icons only, labels as tooltips. */
  collapsed?: boolean;
  /** Adds the collapse button at the bottom left; called with the state it asks for. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Open over the content only for now (AppShell's 63 px strip while the pointer or the focus is on it): the button
   *  says 「展開側邊欄」 whatever the width and asks for collapsed = false, keeping the sidebar open beside the
   *  content. */
  overlay?: boolean;
  /** The product at the top. Prefer { mark, name, href }: collapsed (63 px) it shows only the mark, still a link
   *  named by `name`; open, the mark with the name fading in beside it. Text alone gets its first character in an
   *  accent square as the mark. Any other element is hidden while collapsed. */
  brand?: React.ReactNode | NavBrand;
  /** Default 「主要導覽」. */
  label?: string;
  /** The signed-in person at the foot of the sidebar: avatar, name and role; a menu opens upward with items (帳號,
   *  切換角色, 登出). Collapsed, the avatar alone, its name on hover and focus. */
  account?: NavAccount;
  /** Keeps which lists of children the reader closed in localStorage under this name (AppShell: ui-nav-closed). Without
   *  it they are kept until the page is left. */
  storageKey?: string;
  /** Extra class on the root element. */
  className?: string;
}

export interface NavAccount {
  /** The person's name: 王小明. */
  name: string;
  /** Their role or team, under the name: 助教. */
  role?: string;
  /** A picture (an img) or anything 32 px; default the first character of the name on accent-soft. */
  avatar?: React.ReactNode;
  /** The menu: 帳號, 切換角色, 登出 (a danger item is confirmed, as in Menu). */
  items: MenuItem[];
}

const NONE: string[] = [];

/** The 208 px dashboard sidebar (63 px collapsed). Collapsing folds the open lists of children away with it; opening
 *  brings back the ones that were open. */
export function SideNav({
  sections,
  value,
  onChange,
  collapsed = false,
  onCollapsedChange,
  overlay = false,
  brand,
  label,
  account,
  storageKey,
  className,
}: SideNavProps) {
  const toggle = onCollapsedChange ? () => onCollapsedChange(overlay ? false : !collapsed) : undefined;
  // A page change is announced (not the first page): screen readers hear where they are now.
  const firstValue = React.useRef<string | undefined>(value);
  React.useEffect(() => {
    if (value === firstValue.current) return;
    firstValue.current = undefined;
    const all = sections.flatMap((sec) => sec.items.flatMap((it) => [it, ...(it.children ?? [])]));
    const it = all.find((x) => x.id === value);
    if (it) announce(it.label);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the page changes
  }, [value]);
  // The lists the reader closed. Collapsing the sidebar folds every list away without changing this, so the ones that
  // were open open again with it.
  const [closed, setClosed] = useStored<string[]>(storageKey, asIds, NONE);

  const button = (it: NavItem, sub: boolean, shown = true): React.ReactNode => {
    const kids = it.children ?? [];
    const hasKids = !sub && kids.length > 0;
    const isOpen = hasKids && !collapsed && !closed.includes(it.id);
    // A page whose list is folded away marks its parent.
    const selected = (shown && value === it.id) || (hasKids && !isOpen && kids.some((c) => c.id === value));
    const toggles = hasKids && !collapsed;
    return (
      <React.Fragment key={it.id}>
        <div className="ui-nav-row">
          <button
            type="button"
            className={cx('ui-nav-item', sub && 'is-sub', selected && 'is-selected')}
            aria-current={selected ? 'page' : undefined}
            aria-expanded={toggles ? isOpen : undefined}
            aria-label={collapsed ? it.label : undefined}
            // Collapsed, a parent opens its first page; the page switches between its siblings itself.
            onClick={() => (toggles ? setClosed(isOpen ? [...closed, it.id] : closed.filter((id) => id !== it.id)) : onChange?.(kids[0]?.id ?? it.id))}
          >
            {it.icon && !sub ? <IconOf icon={it.icon} size={22} filled={selected} className="ui-nav-icon" /> : null}
            <span className="ui-nav-label">{it.label}</span>
            {hasKids ? <Icon name="caret-right" size={16} className={cx('ui-nav-chev', isOpen && 'is-open')} /> : null}
          </button>
          {collapsed && !sub ? (
            <span className="ui-nav-tip" role="tooltip">
              {it.label}
            </span>
          ) : null}
        </div>
        {hasKids ? (
          // Always there, so it can open and close by its height; closed, it is `visibility: hidden` (no Tab stops).
          <div className={cx('ui-nav-sub', isOpen && 'is-open')}>
            <div className="ui-nav-sub-in">{kids.map((c) => button(c, true, isOpen))}</div>
          </div>
        ) : null}
      </React.Fragment>
    );
  };
  const entry = (it: NavItem) => (
    <div key={it.id} className="ui-nav-entry">
      {button(it, false)}
    </div>
  );

  const toggleLabel = collapsed || overlay ? tr('展開側邊欄') : tr('收合側邊欄');
  return (
    <aside className={cx('ui-sidenav', collapsed && 'is-collapsed', className)}>
      {brand ? <NavBrandRow brand={brand} collapsed={collapsed} /> : null}
      <nav className="ui-nav-list" aria-label={label || tr('主要導覽')}>
        <div className="ui-nav-inner">
          {sections.map((sec, i) =>
            sec.title ? (
              <div key={i} className="ui-nav-group" role="group" aria-label={sec.title}>
                {/* As tall collapsed as open: the items stay where they are when the sidebar opens over the content. */}
                <div className={cx('ui-nav-title', i === 0 && 'is-first')} aria-hidden="true">
                  <span className="ui-nav-title-text">{sec.title}</span>
                </div>
                {sec.items.map(entry)}
              </div>
            ) : (
              <React.Fragment key={i}>
                {i > 0 ? <div className="ui-nav-divider" role="separator" /> : null}
                {sec.items.map(entry)}
              </React.Fragment>
            ),
          )}
        </div>
      </nav>
      {account ? (
        <div className="ui-nav-account">
          <Menu
            items={account.items}
            side="top"
            align="start"
            label={tr('{name} 的帳號選單', { name: account.role ? account.name + tr('，') + account.role : account.name })}
            header={collapsed ? (account.role ? account.name + tr('，') + account.role : account.name) : undefined}
            triggerClassName="ui-nav-acct"
            trigger={
              <>
                <span className="ui-nav-avatar" aria-hidden="true">
                  {account.avatar ?? Array.from(account.name)[0]}
                </span>
                <span className="ui-nav-who" aria-hidden="true">
                  <span className="ui-nav-who-name">{account.name}</span>
                  {account.role ? <span className="ui-nav-who-role">{account.role}</span> : null}
                </span>
                <Icon name="caret-up" size={16} className="ui-nav-acct-caret" />
              </>
            }
          />
          {collapsed ? (
            <span className="ui-nav-tip" role="tooltip">
              {account.name}
            </span>
          ) : null}
        </div>
      ) : null}
      {toggle ? (
        <div className="ui-nav-foot">
          <Tooltip label={toggleLabel} side="right" describe={false}>
            <button type="button" className="ui-nav-collapse" aria-label={toggleLabel} onClick={toggle}>
              <Icon name="sidebar-simple" size={22} />
            </button>
          </Tooltip>
        </div>
      ) : null}
    </aside>
  );
}

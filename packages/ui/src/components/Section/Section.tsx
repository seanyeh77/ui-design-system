import * as React from 'react';
import { Icon, type IconName } from '../../icons/Icon';
import { tr } from '../../i18n';
import { InSection } from '../../internal/clamp';
import { cx } from '../../internal/util';
import { useStored } from '../../internal/stored';
import { IconButton } from '../IconButton/IconButton';
import { includeIcons } from '../../icons/store';
import phArrowsInLineVertical from '../../icons/ph/arrows-in-line-vertical';
import phArrowsOutLineVertical from '../../icons/ph/arrows-out-line-vertical';
import phCaretRight from '../../icons/ph/caret-right';

includeIcons(phArrowsInLineVertical, phArrowsOutLineVertical, phCaretRight);

/** What a SectionGroup shares with its sections: the last 「全部展開／全部收合」 and who is open. */
interface GroupCtx {
  /** Bumped on every 「全部展開／全部收合」, with the state it asked for. */
  all: { n: number; open: boolean };
  report: (key: string, open: boolean | null) => void;
  /** Some section is closed (or none reported yet): the toggle opens all; otherwise it closes all. */
  anyClosed: boolean;
  setAll: (open: boolean) => void;
}
const Group = React.createContext<GroupCtx | null>(null);

// SA: the open and close animation, the same as TreeList's children growing out of a folder.
const MOVE_MS = 260;

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// A stored open state: '1' or '0'; anything else gives the default.
function parseOpen(raw: string): boolean {
  if (raw === '1' || raw === '0') return raw === '1';
  throw new Error('not a stored open state');
}
const serializeOpen = (v: boolean) => (v ? '1' : '0');

/** One of the six category colors, the same as the charts' (1 follows the accent). */
export type SectionColor = 1 | 2 | 3 | 4 | 5 | 6;
// chart-4 is the neutral 「其他」 color (internal/categories).
const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-5)', 'var(--chart-6)', 'var(--chart-7)'];

export interface SectionProps {
  /** The heading, 16 px semibold. */
  title: React.ReactNode;
  /** Key numbers under the title, shown open or closed: 「29 個指令、4 個 namespace、3 個沒有逾時」. Muted 14 px.
   *  Part of the button: no links or buttons in it. */
  summary?: React.ReactNode;
  /** A filled icon left of the title that says what the section holds. In a group, give one to every section or none. */
  icon?: IconName;
  /** The icon's color, one per section so they are easy to tell apart. Default: grey. Never a status. */
  color?: SectionColor;
  /** Uncontrolled: open at first. Default false. A stored state (storageKey) wins. */
  defaultOpen?: boolean;
  /** Controlled: open or closed; pair with onOpenChange. */
  open?: boolean;
  /** Called with the new state when the title is clicked, the address jumps here, or 「全部展開／全部收合」. */
  onOpenChange?: (open: boolean) => void;
  /** Anchor. When the address hash (or a link in the page) points at this id, the section opens and scrolls to its title. */
  id?: string;
  /** Closed: the content is not rendered at all. Default false: it stays in the page hidden, and the browser's find
   *  (Ctrl+F) opens the section when it finds text in it. Set it on very long sections. */
  lazy?: boolean;
  /** Remembers open or closed in localStorage under this key. If storage fails it works the same, without remembering. */
  storageKey?: string;
  /** Controls at the right, before the caret, such as a copy IconButton. Outside the title button: clicking them does not open
   *  or close the section. */
  actions?: React.ReactNode;
  /** Heading level of the title. Default 3. The size stays 16 px whatever the level. */
  level?: 2 | 3 | 4 | 5 | 6;
  /** The content shown while the section is open. */
  children?: React.ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/** A part of a page that can be closed: its icon, title and summary stay visible. The content opens on a soft panel
 *  lined up with the title; the caret at the right turns (260 ms, none with reduced motion). */
export function Section(p: SectionProps) {
  const group = React.useContext(Group);
  const uid = React.useId();
  // Closed or defaultOpen on the server and the first browser render, then the stored state (storageKey).
  const [own, setOwn] = useStored(p.storageKey ? 'ui-section:' + p.storageKey : undefined, parseOpen, p.defaultOpen ?? false, serializeOpen);
  const open = p.open ?? own;
  const set = React.useCallback(
    (v: boolean) => {
      // Stored even when controlled, so an uncontrolled use with the same key starts from it.
      setOwn(v);
      p.onOpenChange?.(v);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setOwn, p.onOpenChange],
  );
  const setRef = React.useRef(set);
  const openRef = React.useRef(open);
  React.useLayoutEffect(() => {
    setRef.current = set;
    openRef.current = open;
  });

  // Lazy content stays mounted until the closing animation ends, so it has something to shrink.
  const [prevOpen, setPrevOpen] = React.useState(open);
  const [linger, setLinger] = React.useState(false);
  if (prevOpen !== open) {
    setPrevOpen(open);
    setLinger(!open);
  }
  React.useEffect(() => {
    if (!linger) return;
    const t = window.setTimeout(() => setLinger(false), reduced() ? 0 : MOVE_MS);
    return () => window.clearTimeout(t);
  }, [linger]);

  // Not lazy: closed content is hidden="until-found", so the browser's find still reaches it and opens the section.
  const inner = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = inner.current;
    if (!el || p.lazy) return;
    if (open) {
      el.removeAttribute('hidden');
      return;
    }
    const t = window.setTimeout(() => el.setAttribute('hidden', 'until-found'), reduced() ? 0 : MOVE_MS);
    const found = () => setRef.current(true);
    el.addEventListener('beforematch', found);
    return () => {
      window.clearTimeout(t);
      el.removeEventListener('beforematch', found);
    };
  }, [open, p.lazy]);

  // The address points here: open and scroll to the title.
  const head = React.useRef<HTMLHeadingElement>(null);
  React.useEffect(() => {
    if (!p.id) return;
    const check = () => {
      if (decodeURIComponent(location.hash.slice(1)) !== p.id) return;
      if (!openRef.current) setRef.current(true);
      requestAnimationFrame(() => head.current?.scrollIntoView?.({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' }));
    };
    check();
    window.addEventListener('hashchange', check);
    return () => window.removeEventListener('hashchange', check);
  }, [p.id]);

  // 「全部展開／全部收合」 from the group, and this section's state reported back to it.
  const seen = React.useRef(group?.all.n ?? 0);
  React.useEffect(() => {
    if (!group || group.all.n === seen.current) return;
    seen.current = group.all.n;
    if (group.all.open !== openRef.current) setRef.current(group.all.open);
  }, [group, group?.all.n, group?.all.open]);
  const report = group?.report;
  React.useEffect(() => {
    report?.(uid, open);
  }, [report, uid, open]);
  React.useEffect(() => () => report?.(uid, null), [report, uid]);

  // Closed from its header while that is held at the top of the screen: go back to where the section starts, or the
  // reader would land in whatever comes after it.
  const root = React.useRef<HTMLElement>(null);
  const row = React.useRef<HTMLDivElement>(null);
  const toggle = () => {
    const held = open && !!root.current && !!row.current && row.current.getBoundingClientRect().top > root.current.getBoundingClientRect().top + 1;
    set(!open);
    if (held) root.current?.scrollIntoView?.({ block: 'start' });
  };

  const H = `h${p.level ?? 3}` as 'h3';
  const body = uid + '-body';
  const showContent = !p.lazy || open || linger;
  return (
    <section
      ref={root}
      id={p.id}
      className={cx('ui-sec', open && 'is-open', p.icon && 'has-icon', p.className)}
      style={p.color ? ({ '--sec-color': COLORS[p.color - 1] } as React.CSSProperties) : undefined}
    >
      <div ref={row} className="ui-sec-row">
        <H ref={head} className="ui-sec-h">
          <button type="button" className="ui-sec-btn" aria-expanded={open} aria-controls={body} onClick={toggle}>
            {p.icon ? <Icon name={p.icon} size={26} filled className="ui-sec-icon" /> : null}
            <span className="ui-sec-text">
              <span className="ui-sec-title">{p.title}</span>
              {p.summary != null && p.summary !== false ? <span className="ui-sec-sum">{p.summary}</span> : null}
            </span>
            <Icon name="caret-right" size={18} className="ui-sec-caret" />
          </button>
        </H>
        {p.actions ? <div className="ui-sec-actions">{p.actions}</div> : null}
      </div>
      <div id={body} className="ui-sec-body">
        <div ref={inner} className="ui-sec-in">
          {showContent ? (
            <div className="ui-sec-content">
              <div className="ui-sec-panel">
                <InSection.Provider value={true}>{p.children}</InSection.Provider>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export interface SectionGroupProps {
  /** Sections. One icon button above them on the right opens them all, or closes them all once all are open
   *  (「全部展開」「全部收合」 as its tooltip and name). */
  children?: React.ReactNode;
  /** More controls on the same row, left of the button. */
  actions?: React.ReactNode;
  /** false: no row above the sections; put <SectionGroupToggle /> where you want it, such as the card's title row next
   *  to its other icon buttons. It must be inside the SectionGroup. Default true. */
  bar?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** A run of Sections in one frame (none inside a Card), with one 「全部展開／全部收合」 icon button. */
export function SectionGroup({ children, actions, bar = true, className }: SectionGroupProps) {
  const [all, setAllState] = React.useState({ n: 0, open: false });
  const [states, setStates] = React.useState<Record<string, boolean>>({});
  const report = React.useCallback((key: string, open: boolean | null) => {
    setStates((s) => {
      if (open === null) return key in s ? Object.fromEntries(Object.entries(s).filter(([id]) => id !== key)) : s;
      return s[key] === open ? s : { ...s, [key]: open };
    });
  }, []);
  const setAll = React.useCallback((open: boolean) => setAllState((a) => ({ n: a.n + 1, open })), []);
  const vals = Object.values(states);
  const anyClosed = vals.length === 0 || vals.some((v) => !v);
  const ctx = React.useMemo(() => ({ all, report, anyClosed, setAll }), [all, report, anyClosed, setAll]);
  return (
    <Group.Provider value={ctx}>
      <div className={cx('ui-sec-group', className)}>
        {bar ? (
          <div className="ui-sec-bar">
            {actions ?? null}
            <SectionGroupToggle />
          </div>
        ) : null}
        <div className="ui-sec-frame">{children}</div>
      </div>
    </Group.Provider>
  );
}

export interface SectionGroupToggleProps {
  /** Extra class on the root element. */
  className?: string;
}

/** GB: the 「全部展開／全部收合」 icon button of the SectionGroup around it, for a place of your own (with bar={false}).
 *  Opens every section while any is closed, else closes them all; its tooltip and name say which. */
export function SectionGroupToggle({ className }: SectionGroupToggleProps) {
  const g = React.useContext(Group);
  if (!g) return null;
  const open = g.anyClosed;
  return (
    <IconButton
      className={cx('ui-sec-toggle', className)}
      icon={open ? 'arrows-out-line-vertical' : 'arrows-in-line-vertical'}
      label={open ? tr('全部展開') : tr('全部收合')}
      onClick={() => g.setAll(open)}
    />
  );
}

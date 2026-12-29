import * as React from 'react';
import { announce } from '../../announce';
import { tr } from '../../i18n';
import { Icon, IconOf, type IconSource } from '../../icons/Icon';
import { includeIcons } from '../../icons/store';
import phX from '../../icons/ph/x';
import { devWarn } from '../../internal/dev';
import { useFocusRescue } from '../../internal/focus';
import { browserKey, cx, idPart, useCut, watchSize } from '../../internal/util';
import { Tooltip } from '../Tooltip/Tooltip';

includeIcons(phX);

export interface EditorTab {
  /** Unique id: value and every callback use it. In rows that share a `group`, unique across them. */
  id: string;
  /** The file's or terminal's name. Longer than 160 px it is cut, with the whole name in a tooltip. */
  label: string;
  /** A built-in icon name such as 'terminal-window', or custom path data. */
  icon?: IconSource;
  /** false: no × and Delete does nothing, e.g. for the only tab left. Default true (with onClose). */
  closable?: boolean;
}

export interface EditorTabsProps {
  /** aria-label of the row, e.g. 「終端機」. */
  label: string;
  /** The open tabs, in order. */
  items: EditorTab[];
  /** The id of the open tab (controlled). */
  value: string;
  /** A tab was chosen. `keyboard` true: with ← → Home End, so the focus stays on the tab. False: a click, Enter or
   *  Space (also on the open tab), so the page may move the focus into the content. */
  onChange: (id: string, how: { keyboard: boolean }) => void;
  /** ×, a middle click or Delete: take the tab out of items, and pick the next value when it was the open one. */
  onClose?: (id: string) => void;
  /** Lets tabs be dragged. A tab was dropped in this row, or moved with Shift + ← →: put `id` before the tab
   *  `beforeId`, or last for null. With `group` it may come from another row: take it out there. */
  onMove?: (id: string, beforeId: string | null) => void;
  /** Rows with the same name take each other's tabs. Default: a row takes only its own. */
  group?: string;
  /** A drag of one of this row's tabs began: show the page's own drop areas (they handle dragover and drop). */
  onDragStart?: (id: string) => void;
  /** That drag ended, dropped or not; after onMove or the page's own drop. */
  onDragEnd?: () => void;
  /** false: another row on the page is the one in use, so this row's open tab has quieter text. Default true. */
  live?: boolean;
  /** Right after the last tab: a quiet IconButton with a plus. It stays in view when the tabs scroll. */
  add?: React.ReactNode;
  /** At the right end: quiet IconButtons, e.g. split and delete. */
  actions?: React.ReactNode;
  /** The background of the content under the row, a token name or a color: the open tab has the same. Default 'surface'. */
  ground?: string;
  /** Links the tabs with the panels: a tab's id is `<idPrefix>-tab-<id>`, and its panel (role="tabpanel") must have
   *  the id `<idPrefix>-panel-<id>`. The open tab's panel has to be on the page. */
  idPrefix?: string;
  /** Extra class on the root element. */
  className?: string;
}

const MIME = 'application/x-ui-tab-';

/** One tab. The × is for the pointer only (a tab may not hold a button): Delete closes it, and screen readers get a
 *  close button after the row. */
function Tab({
  item,
  on,
  tabId,
  panelId,
  closable,
  onPick,
  onKeyDown,
  onClose,
}: {
  item: EditorTab;
  on: boolean;
  tabId: string;
  panelId?: string;
  closable: boolean;
  onPick: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onClose: () => void;
}) {
  const name = React.useRef<HTMLSpanElement>(null);
  const cut = useCut(name, item.label);
  return (
    <>
      <Tooltip label={item.label} side="bottom" describe={false} disabled={!cut}>
        {/* Not a <button>: Firefox does not drag one. */}
        <div
          role="tab"
          id={tabId}
          aria-selected={on}
          aria-controls={on ? panelId : undefined}
          aria-keyshortcuts={closable ? 'Delete' : undefined}
          tabIndex={on ? 0 : -1}
          className="ui-etab-main"
          onClick={onPick}
          onKeyDown={onKeyDown}
        >
          {item.icon ? <IconOf icon={item.icon} size={16} /> : null}
          <span ref={name} className="ui-etab-name">
            {item.label}
          </span>
        </div>
      </Tooltip>
      {closable ? (
        // The press must not take the focus out of the content.
        <span className="ui-etab-x" aria-hidden="true" onMouseDown={(e) => e.preventDefault()} onClick={onClose}>
          <Icon name="x" size={12} />
        </span>
      ) : null}
    </>
  );
}

/** Open files or terminals as in a code editor: a row on a darker ground, the open tab one surface with the content
 *  below. Tabs close, and move within a row, to another row or to the page's own drop areas. */
export function EditorTabs({
  label,
  items,
  value,
  onChange,
  onClose,
  onMove,
  group,
  onDragStart,
  onDragEnd,
  live = true,
  add,
  actions,
  ground = 'surface',
  idPrefix,
  className,
}: EditorTabsProps) {
  const own = React.useId();
  const ids = idPrefix ?? own;
  const track = React.useRef<HTMLDivElement>(null);
  const [more, setMore] = React.useState({ left: false, right: false });
  const [dragging, setDragging] = React.useState<string | null>(null);
  // Where the dragged tab would land: before this id, or last (null); undefined: nowhere.
  const [before, setBefore] = React.useState<string | null | undefined>(undefined);
  // MIME types are lower case and take few characters.
  const type = MIME + Array.from(group ?? own, (c) => c.charCodeAt(0).toString(16)).join('-');
  const at = items.findIndex((t) => t.id === value);
  const sig = items.map((t) => t.id).join('\n');
  devWarn(
    at < 0 && items.length > 0,
    'EditorTabs',
    `value "${value}" is not the id of a tab, so no tab is open and Tab cannot reach the row. Pass the id of one of items.`,
  );

  const tabEl = (id: string | undefined) => [...(track.current?.children ?? [])].find((e): e is HTMLElement => e instanceof HTMLElement && e.dataset.id === id);
  const mainEl = (id: string | undefined) => tabEl(id)?.querySelector<HTMLElement>('[role=tab]') ?? null;
  useFocusRescue(track, () => mainEl(value));

  const edges = React.useCallback(() => {
    const el = track.current;
    if (!el) return;
    const left = el.scrollLeft > 1;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setMore((m) => (m.left === left && m.right === right ? m : { left, right }));
  }, []);
  // The open tab in view, without scrolling the page: when it changes, when tabs come and go, when the row resizes.
  React.useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    return watchSize(
      el,
      () => {
        const tab = tabEl(value);
        if (tab) {
          if (tab.offsetLeft - 8 < el.scrollLeft) el.scrollLeft = tab.offsetLeft - 8;
          else if (tab.offsetLeft + tab.offsetWidth + 8 > el.scrollLeft + el.clientWidth) el.scrollLeft = tab.offsetLeft + tab.offsetWidth + 8 - el.clientWidth;
        }
        edges();
      },
      el.children,
    );
  }, [value, sig, edges]);
  // A mouse wheel turns the row; React's own wheel listener could not stop the page from scrolling too.
  React.useEffect(() => {
    const el = track.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX) || el.scrollWidth <= el.clientWidth) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, []);

  const canClose = (t: EditorTab) => !!onClose && t.closable !== false;
  /** Dropping there leaves the order as it is. */
  const same = (id: string, to: string | null) => {
    const i = items.findIndex((t) => t.id === id);
    return i >= 0 && (to === id || to === (items[i + 1]?.id ?? null));
  };

  const key = (e: React.KeyboardEvent, i: number) => {
    if (browserKey(e)) return;
    const t = items[i];
    const n = items.length;
    if (e.shiftKey) {
      const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      if (!step || !onMove) return;
      e.preventDefault();
      if (!items[i + step]) return;
      onMove(t.id, step < 0 ? items[i - 1].id : (items[i + 2]?.id ?? null));
      announce(t.label + tr('，') + tr('第 {i} 項，共 {n} 項', { i: i + step + 1, n }));
      // A moved element can lose the focus when it is put in another place.
      requestAnimationFrame(() => mainEl(t.id)?.focus({ preventScroll: true }));
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      return onChange(t.id, { keyboard: false });
    }
    if (e.key === 'Delete') {
      if (!canClose(t)) return;
      e.preventDefault();
      return onClose?.(t.id);
    }
    const to = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    if (to === i) return;
    mainEl(items[to].id)?.focus({ preventScroll: true });
    onChange(items[to].id, { keyboard: true });
  };

  const latest = React.useRef({ onDragEnd });
  React.useEffect(() => {
    latest.current = { onDragEnd };
  });
  const start = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData(type, id);
    e.dataTransfer.effectAllowed = 'move';
    // The next frame: the browser first takes its picture of the tab as it is.
    requestAnimationFrame(() => setDragging(id));
    onDragStart?.(id);
    // On the window: a tab dropped in another row is gone from this one, and its own dragend never comes.
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      for (const ev of ['dragend', 'drop'] as const) window.removeEventListener(ev, later, true);
      requestAnimationFrame(() => setDragging(null));
      latest.current.onDragEnd?.();
    };
    // After the drop's own handlers.
    const later = () => setTimeout(end);
    for (const ev of ['dragend', 'drop'] as const) window.addEventListener(ev, later, true);
  };
  const over = (e: React.DragEvent) => {
    if (!onMove || !e.dataTransfer.types.includes(type)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const el = track.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    if (e.clientX < box.left + 28) el.scrollLeft -= 8;
    else if (e.clientX > box.right - 28) el.scrollLeft += 8;
    const next = items.find((t) => {
      const r = tabEl(t.id)?.getBoundingClientRect();
      return r && e.clientX < r.left + r.width / 2;
    });
    setBefore(next?.id ?? null);
  };
  const drop = (e: React.DragEvent) => {
    setBefore(undefined);
    if (!onMove || !e.dataTransfer.types.includes(type)) return;
    e.preventDefault();
    e.stopPropagation();
    const id = e.dataTransfer.getData(type);
    const to = before === undefined ? null : before;
    if (id && !same(id, to)) onMove(id, to);
  };
  const mark = before !== undefined && !(dragging && same(dragging, before)) ? before : undefined;
  const open = items[at];

  return (
    <div
      className={cx('ui-etabs', !live && 'is-quiet', className)}
      style={{ '--etabs-ground': /^[a-z][a-z0-9-]*$/.test(ground) ? `var(--${ground})` : ground } as React.CSSProperties}
      onDragOver={over}
      onDragLeave={(e) => {
        if (!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget))) setBefore(undefined);
      }}
      onDrop={drop}
    >
      <div
        ref={track}
        className={cx('ui-etabs-track', more.left && 'has-more-left', more.right && 'has-more-right')}
        role="tablist"
        aria-label={label}
        onScroll={edges}
      >
        {items.map((t, i) => (
          <div
            key={t.id}
            role="presentation"
            data-id={t.id}
            className={cx('ui-etab', t.id === value && 'is-on', canClose(t) && 'is-closable', dragging === t.id && 'is-dragged')}
            draggable={!!onMove || !!onDragStart}
            onDragStart={(e) => start(e, t.id)}
            // Without this a middle press starts the browser's own scrolling.
            onMouseDown={(e) => e.button === 1 && e.preventDefault()}
            onAuxClick={(e) => {
              if (e.button === 1 && canClose(t)) onClose?.(t.id);
            }}
          >
            <Tab
              item={t}
              on={t.id === value}
              tabId={`${ids}-tab-${idPart(t.id)}`}
              panelId={idPrefix ? `${idPrefix}-panel-${idPart(t.id)}` : undefined}
              closable={canClose(t)}
              onPick={() => onChange(t.id, { keyboard: false })}
              onKeyDown={(e) => key(e, i)}
              onClose={() => onClose?.(t.id)}
            />
            {mark === t.id || (mark === null && i === items.length - 1) ? <span className={cx('ui-etab-line', mark === null && 'is-after')} /> : null}
          </div>
        ))}
      </div>
      {open && canClose(open) ? (
        <button type="button" tabIndex={-1} className="ui-visually-hidden" onClick={() => onClose?.(open.id)}>
          {tr('關閉 {name}', { name: open.label })}
        </button>
      ) : null}
      {add ? <div className="ui-etabs-add">{add}</div> : null}
      {actions ? <div className="ui-etabs-actions">{actions}</div> : null}
    </div>
  );
}

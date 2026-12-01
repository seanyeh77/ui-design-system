import * as React from 'react';
import { useReturnFocus } from '../../internal/focus';
import { announce } from '../../announce';
import { Dialog } from '@base-ui/react/dialog';
import { CodeText } from '../InlineCode/InlineCode';
import { tr } from '../../i18n';
import { Icon, IconOf, type IconSource } from '../../icons/Icon';
import { cx } from '../../internal/util';
import { devWarn } from '../../internal/dev';
import { baseReason, useOpenState, type OpenChangeReason } from '../../internal/open';
import { includeIcons } from '../../icons/store';
import phCommand from '../../icons/ph/command';
import phFile from '../../icons/ph/file';
import phFileCode from '../../icons/ph/file-code';
import phFileText from '../../icons/ph/file-text';
import phGear from '../../icons/ph/gear';
import phMagnifyingGlass from '../../icons/ph/magnifying-glass';

import phArrowUp from '../../icons/ph/arrow-up';
import phArrowDown from '../../icons/ph/arrow-down';

includeIcons(phArrowUp, phArrowDown, phCommand, phFile, phFileCode, phFileText, phGear, phMagnifyingGlass);

export interface PaletteItem {
  id?: string | number;
  label: string;
  /** Under the label; `backticks` are code. */
  detail?: string;
  /** What it is: 'page', 'setting', 'command', 'file' (icon and name built in, the name read in the current language), or
   *  your own kinds (with `kinds`), shown as written. Picks the icon. */
  kind?: PaletteKind | (string & {});
  /** Overrides the kind's icon. */
  icon?: IconSource;
  /** The label is code: Geist Mono. */
  code?: boolean;
  /** More words that find it. */
  keywords?: string[];
}

/** The built-in kinds: a stable id, its icon and its name (through tr()). */
export type PaletteKind = 'page' | 'setting' | 'command' | 'file';
const KINDS: Record<PaletteKind, [icon: IconSource, name: string]> = {
  page: ['file-text', '頁面'],
  setting: ['gear', '設定'],
  command: ['command', '指令'],
  file: ['file-code', '檔案'],
};
// The Chinese names used as kinds before the ids: they still work, with a warning.
const OLD_KINDS: Record<string, PaletteKind> = { 頁面: 'page', 設定: 'setting', 指令: 'command', 檔案: 'file' };

/** A kind's icon and the name shown and read for it: your kinds as written, the built-in ones translated. */
function kindOf(kind: string, kinds: Record<string, IconSource> | undefined): { icon?: IconSource; name: string } {
  if (kinds?.[kind]) return { icon: kinds[kind], name: kind };
  const id = Object.hasOwn(KINDS, kind) ? (kind as PaletteKind) : OLD_KINDS[kind];
  devWarn(
    !!OLD_KINDS[kind],
    'CommandPalette',
    `kind '${kind}' is the old Chinese name of a built-in kind, which cannot be translated. Pass kind: '${OLD_KINDS[kind]}' instead.`,
  );
  return id ? { icon: KINDS[id][0], name: tr(KINDS[id][1]) } : { name: kind };
}

export interface CommandPaletteProps<T extends PaletteItem = PaletteItem> {
  /** Controlled: shown while true. Leave it out to let the palette keep its own state (Ctrl K still opens it). */
  open?: boolean;
  /** Uncontrolled: whether it starts open. */
  defaultOpen?: boolean;
  /** Called with the new state and why: 'hotkey' (Ctrl K), 'select' (a result was chosen), 'escape', 'outside'. */
  onOpenChange?: (open: boolean, reason?: OpenChangeReason) => void;
  /** Every item that can be found. */
  items: T[];
  /** Called with the item the person opens (Enter or a press). */
  onSelect?: (item: T) => void;
  /** Default 「搜尋」. */
  placeholder?: string;
  /** Shown before anything is typed. */
  recent?: T[];
  /** Default 「最近開啟」. */
  recentLabel?: string;
  /** Shown with nothing typed and no recent items. Default 「輸入名稱開始搜尋」. */
  emptyText?: string;
  /** Shown and read out when the typed text finds nothing, e.g. what else to try. `{q}` is the typed text; a function
   *  gets it. Default 「找不到符合「{q}」的結果」. Not an item, so it is never counted as a result. */
  noResultsText?: string | ((query: string) => string);
  /** Icon for each of your own kinds: { 函式: 'brackets-curly' }. */
  kinds?: Record<string, IconSource>;
  /** false: items are already filtered (server search with onQueryChange). */
  filter?: boolean;
  /** Called on every change of the search text, for results the app fetches itself. */
  onQueryChange?: (query: string) => void;
  /** Shows 「搜尋中」 when there are no items yet. */
  loading?: boolean;
  /** How many matched before you cut the list down to items (RA): the line under the results then says how many
   *  more there are, e.g. 「顯示 30 筆，另有 17 筆，請輸入更長的字」. Without it the line says 「共 30 筆」. */
  total?: number;
  /** Most results shown. Default 50. */
  limit?: number;
  /** Ctrl K / ⌘K toggles it. Default true. */
  hotkey?: boolean;
  /** The search text when the palette opens. */
  defaultQuery?: string;
  /** Default 「搜尋」. */
  label?: string;
}

/** The score of an item for a query: label starts with it, label contains it, other text contains it; null: no match. */
function score(it: PaletteItem, q: string): [rank: number, at: number] | null {
  const i = it.label.toLowerCase().indexOf(q);
  if (i === 0) return [0, 0];
  if (i > 0) return [1, i];
  const more = [it.detail, it.kind, it.kind && kindOf(it.kind, undefined).name, ...(it.keywords ?? [])].join(' ').toLowerCase();
  return more.includes(q) ? [2, -1] : null;
}

/** One search for everything, opened with Ctrl K (⌘K). A panel in the middle of the screen; results sorted by relevance. */
export function CommandPalette<T extends PaletteItem = PaletteItem>(props: CommandPaletteProps<T>) {
  const {
    open: openProp,
    defaultOpen,
    onOpenChange: reportOpen,
    items,
    onSelect,
    placeholder,
    recent,
    recentLabel,
    emptyText,
    noResultsText,
    kinds,
    filter = true,
    onQueryChange,
    loading,
    total,
    limit = 50,
    hotkey = true,
    defaultQuery = '',
    label,
  } = props;
  const [open, onOpenChange] = useOpenState({ open: openProp, defaultOpen, onOpenChange: reportOpen });
  const [q, setQ] = React.useState(defaultQuery);
  const [active, setActive] = React.useState(0);
  useReturnFocus(open);
  // Every open starts from the default query; opens come from the open prop, so compare during render.
  const [wasOpen, setWasOpen] = React.useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setQ(defaultQuery);
      setActive(0);
    }
  }
  const list = React.useRef<HTMLUListElement>(null);
  const id = React.useId();
  const toggle = React.useRef(onOpenChange);
  const reportQuery = React.useRef(onQueryChange);
  React.useLayoutEffect(() => {
    toggle.current = onOpenChange;
    reportQuery.current = onQueryChange;
  });
  React.useEffect(() => {
    if (open) reportQuery.current?.(defaultQuery);
  }, [open, defaultQuery]);
  React.useEffect(() => {
    if (!hotkey) return;
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        toggle.current(!open, 'hotkey');
      }
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [hotkey, open]);
  const query = q.trim().toLowerCase();
  const shown: { it: T; at: number }[] = (
    filter === false
      ? items.map((it) => ({ it, at: -1 }))
      : !query
        ? (recent ?? []).map((it) => ({ it, at: -1 }))
        : items
            .map((it, i) => {
              const r = score(it, query);
              return r ? { it, rank: r[0], at: r[1], i } : null;
            })
            .filter((x) => x !== null)
            .sort((a, b) => a.rank - b.rank || a.i - b.i)
  ).slice(0, limit);
  const act = Math.min(active, Math.max(0, shown.length - 1));
  React.useEffect(() => {
    list.current?.querySelector('.is-active')?.scrollIntoView?.({ block: 'nearest' });
  }, [act, open]);
  const pick = (it: T) => {
    onOpenChange(false, 'select');
    onSelect?.(it);
  };
  const onKey = (e: React.KeyboardEvent) => {
    // Enter and arrows during IME composition (注音, 倉頡) belong to the input method.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const d = e.key === 'ArrowDown' ? 1 : -1;
      setActive(shown.length ? (act + d + shown.length) % shown.length : 0);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (shown[act]) pick(shown[act].it);
    }
  };
  const labelOf = (it: T, at: number) => {
    const t = it.label;
    return (
      <span className={cx('ui-pal-label', it.code && 'is-code')}>
        {at >= 0 && query ? (
          <>
            {t.slice(0, at)}
            <mark className="ui-pal-hit">{t.slice(at, at + query.length)}</mark>
            {t.slice(at + query.length)}
          </>
        ) : (
          t
        )}
      </span>
    );
  };
  const none = (t: string) => (typeof noResultsText === 'function' ? noResultsText(t) : (noResultsText ?? tr('找不到符合「{q}」的結果')).replace('{q}', t));
  const empty = query ? none(q.trim()) : emptyText || tr('輸入名稱開始搜尋');
  // The page's live region reads the result count (or 「找不到…」) after typing settles; a message inserted fresh
  // into the dialog is not read by most screen readers.
  // RA: a line under the results with the count, and how many were cut off; a cut list is read out the same way.
  const more = total != null && total > shown.length ? total - shown.length : 0;
  const count = more ? tr('顯示 {n} 筆，另有 {m} 筆，請輸入更長的字', { n: shown.length, m: more }) : tr('共 {n} 筆', { n: shown.length });
  const said = !open ? '' : !query ? '' : loading ? tr('搜尋中') : shown.length ? (more ? count : tr('找到 {n} 筆結果', { n: shown.length })) : empty;
  // Read again for every new query and every end of loading, also when the text is the same (「找到 2 筆結果」 for
  // 「IB」 and then for 「IBT」).
  React.useEffect(() => {
    if (!said) return;
    const t = setTimeout(() => announce(said), 400);
    return () => clearTimeout(t);
  }, [said, query, loading]);
  return (
    <Dialog.Root open={open} onOpenChange={(next, details) => onOpenChange(next, baseReason(details?.reason))}>
      <Dialog.Portal>
        <Dialog.Backdrop className="ui-pal-backdrop" />
        <Dialog.Popup className="ui-pal" aria-label={label || tr('搜尋')}>
          <div className="ui-pal-head">
            <Icon name="magnifying-glass" className="ui-pal-icon" />
            <input
              className="ui-pal-input"
              type="text"
              value={q}
              placeholder={placeholder || tr('搜尋')}
              role="combobox"
              aria-expanded={shown.length > 0}
              aria-controls={shown.length ? id : undefined}
              aria-autocomplete="list"
              aria-activedescendant={shown[act] ? `${id}-${act}` : undefined}
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="go"
              onChange={(e) => {
                setQ(e.target.value);
                setActive(0);
                onQueryChange?.(e.target.value);
              }}
              onKeyDown={onKey}
            />
            <Dialog.Close className="ui-pal-cancel">{tr('取消')}</Dialog.Close>
          </div>
          {!query && shown.length && recent ? <div className="ui-pal-group">{recentLabel || tr('最近開啟')}</div> : null}
          {shown.length ? (
            <ul ref={list} id={id} className="ui-pal-list" role="listbox" aria-label={tr('搜尋結果')}>
              {shown.map(({ it, at }, i) => (
                <li
                  key={it.id ?? i}
                  id={`${id}-${i}`}
                  role="option"
                  aria-selected={i === act}
                  className={cx('ui-pal-item', i === act && 'is-active')}
                  onMouseMove={() => act !== i && setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(it)}
                >
                  <span className="ui-pal-kind" title={it.kind ? kindOf(it.kind, kinds).name : undefined}>
                    <IconOf icon={it.icon ?? (it.kind ? kindOf(it.kind, kinds).icon : undefined) ?? 'file'} size={16} />
                  </span>
                  <span className="ui-pal-text">
                    <span className="ui-pal-line">
                      {/* Read as 「環境變數 APP_SHM」: the kind first, as it is said, then the name. */}
                      {it.kind ? <span className="ui-visually-hidden">{kindOf(it.kind, kinds).name + ' '}</span> : null}
                      {labelOf(it, at)}
                    </span>
                    {it.detail ? <CodeText className="ui-pal-detail" text={it.detail} /> : null}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ui-pal-empty">{loading ? tr('搜尋中') : empty}</p>
          )}
          {/* Results already listed while more are on their way: say so in the page text too, not only to a screen
              reader, so whoever reads the list (a person or a script) knows it is not final yet. */}
          {loading && shown.length ? <p className="ui-pal-loading">{tr('搜尋中')}</p> : null}
          {query && !loading && shown.length ? (
            // Read out through the live region already (said): here for the eyes only.
            <p className="ui-pal-count" aria-hidden="true">
              {count}
            </p>
          ) : null}
          <div className="ui-pal-keys" aria-hidden="true">
            <span>
              <kbd>
                <Icon name="arrow-up" size={12} className="ui-glyph-trend" />
              </kbd>
              <kbd>
                <Icon name="arrow-down" size={12} className="ui-glyph-trend" />
              </kbd>
              {tr('選擇')}
            </span>
            <span>
              <kbd>Enter</kbd>
              {tr('打開')}
            </span>
            <span>
              <kbd>Esc</kbd>
              {tr('關閉')}
            </span>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

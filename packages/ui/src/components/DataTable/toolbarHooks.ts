import * as React from 'react';
import { announce } from '../../announce';
import { plainMinus } from '../../format';
import { tr } from '../../i18n';
import { copyText } from '../../internal/util';

// 「/」 focuses the search field of the first table on the page that has one (in page order) and that is shown: a table
// in a hidden tab panel, a closed drawer or behind a modal does not take it. One listener for all.
const shortcutTables = new Set<HTMLElement>();
const shortcutListeners = new Set<() => void>();
// Tables hidden or shown later (a tab panel switched, a drawer opened) change size, so the 「/」 hint moves with them.
let shortcutSizes: ResizeObserver | null = null;
const notifyShortcut = () => shortcutListeners.forEach((f) => f());
type Visible = { checkVisibility?: (o?: Record<string, boolean>) => boolean };
/** Rendered and not hidden: not display: none (itself or an ancestor), not visibility: hidden, not inert or aria-hidden. */
function isShown(el: HTMLElement): boolean {
  if (!el.isConnected || el.closest('[inert], [aria-hidden="true"]')) return false;
  const check = (el as HTMLElement & Visible).checkVisibility;
  if (typeof check === 'function') return check.call(el, { checkVisibilityCSS: true, visibilityProperty: true });
  return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
}
const shortcutInput = (el: HTMLElement) => el.querySelector<HTMLInputElement>(':scope > .ui-dt-tools .ui-dt-search input');
const firstShortcutTable = (): HTMLElement | null =>
  [...shortcutTables]
    .filter((el) => isShown(el) && !!shortcutInput(el))
    .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))[0] ?? null;
// Where 「/」 is typed text or a key of the widget itself: fields, lists, grids, menus and dialogs keep it.
const SLASH_OWNERS =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="searchbox"], [role="combobox"], [role="listbox"], [role="grid"], [role="treegrid"], [role="tree"], [role="menu"], [role="menubar"], [role="dialog"], [role="alertdialog"], dialog';
function onSlash(e: KeyboardEvent) {
  if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || e.isComposing) return;
  const t = e.target instanceof Element ? e.target : null;
  if (t?.closest(SLASH_OWNERS)) return;
  const table = firstShortcutTable();
  const input = table ? shortcutInput(table) : null;
  if (!input) return;
  input.focus();
  // Only when the field took the focus: otherwise the key does what it would have done.
  if (document.activeElement === input) e.preventDefault();
}
function registerShortcut(el: HTMLElement, changed: () => void): () => void {
  if (!shortcutTables.size) document.addEventListener('keydown', onSlash);
  if (!shortcutSizes && typeof ResizeObserver !== 'undefined') shortcutSizes = new ResizeObserver(notifyShortcut);
  shortcutTables.add(el);
  shortcutListeners.add(changed);
  shortcutSizes?.observe(el);
  notifyShortcut();
  return () => {
    shortcutTables.delete(el);
    shortcutListeners.delete(changed);
    shortcutSizes?.unobserve(el);
    if (!shortcutTables.size) {
      document.removeEventListener('keydown', onSlash);
      shortcutSizes?.disconnect();
      shortcutSizes = null;
    }
    notifyShortcut();
  };
}

/** Whether this table shows the 「/」 hint: it is the first one on the page whose search field the key focuses. With
 *  the search field's own focus, which hides the hint (one state for the page's toolbar and the zoomed one's). */
export function useSlashHint(rootRef: React.RefObject<HTMLElement | null>, enabled: boolean) {
  const [owner, setOwner] = React.useState(false);
  React.useEffect(() => {
    const el = rootRef.current;
    if (!enabled || !el) return;
    const changed = () => setOwner(firstShortcutTable() === el);
    const off = registerShortcut(el, changed);
    return () => {
      off();
      setOwner(false);
    };
  }, [enabled, rootRef]);
  const [focused, setFocused] = React.useState(false);
  return { owner, focused, setFocused };
}
export type SlashHint = ReturnType<typeof useSlashHint>;

// 「複製成 Markdown」 from the 「⋯」 menu: the menu closes, so a small 「已複製」 shows under it for 2 s and is announced.
export function useCopyTable(text: () => string, onError: (() => void) | undefined) {
  const [copied, setCopied] = React.useState(false);
  const copiedTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(copiedTimer.current), []);
  const copy = () =>
    copyText(plainMinus(text())).then(
      () => {
        setCopied(true);
        announce(tr('已複製'));
        clearTimeout(copiedTimer.current);
        copiedTimer.current = setTimeout(() => setCopied(false), 2000);
      },
      () => onError?.(),
    );
  return { copied, copy };
}

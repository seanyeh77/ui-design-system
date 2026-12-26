import * as React from 'react';
import { tr } from '../../i18n';
import type { IconSource } from '../../icons/Icon';
import { cx, useNarrow } from '../../internal/util';
import { devWarn } from '../../internal/dev';
import { ShellTitle } from '../../internal/shell';
import { Changes, type PageHeaderChange } from './Changes';
import { type BarPlace, useBar } from './useBar';
import { Button } from '../Button/Button';
import { Menu, type MenuItem } from '../Menu/Menu';
import { SepDot } from '../../internal/glyphs';

/** A button of the page header: a verb and an optional icon. */
export interface PageHeaderAction {
  /** A verb: 編輯, 匯出, 出貨. */
  label: string;
  icon?: IconSource;
  onClick?: () => void;
  /** Nothing to do yet, e.g. 「更新」 with no changes: keep the button and disable it, so the page below does not move
   *  when it is needed. */
  disabled?: boolean;
}

export type { PageHeaderChange };

export interface PageHeaderProps {
  /** The record's name, the page's one h1: 「訂單 #1024」. Leave it out when AppShell's top bar shows the title. */
  title?: React.ReactNode;
  /** First on the line under the title, the size of the facts beside it: a Badge, e.g. <Badge status="doing" />. */
  status?: React.ReactNode;
  /** Secondary facts after the status: a list joined with 「 · 」 (no space after a full-width 「）」), or one text:
   *  ['建立於 2026/11/04（三）', '負責人 王小明'] reads 「建立於 2026/11/04（三）· 負責人 王小明」. */
  meta?: React.ReactNode | readonly React.ReactNode[];
  /** The page's one main action, a solid button at the right end. */
  primary?: PageHeaderAction;
  /** Other actions as outline buttons before it; on phones they go into the ⋯ menu. */
  actions?: PageHeaderAction[];
  /** Actions in the ⋯ menu at the very end, e.g. 刪除 (danger items are confirmed). */
  more?: MenuItem[];
  /** What is saved but not public yet: the status becomes a button that lists each change, from what to what, and
   *  choosing one goes to its field. Needs `status`; with an empty list the status is plain text. */
  changes?: readonly PageHeaderChange[];
  /** For a page that is edited: once the actions scroll out of view, a 56 px bar over the content keeps the status, the
   *  primary and ⋯ at the top (wider pages: the title and `actions` too). Needs `primary`. Default false. */
  sticky?: boolean;
  /** Texts: `more` is the name of the ⋯ button (default 「更多操作」). */
  labels?: { more?: string };
  /** Extra class on the root element. */
  className?: string;
}

// A full-width closing bracket already leaves half a character of room: no space after it.
const CLOSE = /[）」』】〕]$/;
/** The facts as shown: a list joined with a small drawn dot (tight after a full-width 「）」), and in text
 *  「（三） 13:00」 written 「（三）13:00」 (the date format's rule). */
function facts(meta: React.ReactNode | readonly React.ReactNode[]): React.ReactNode {
  const tidy = (t: React.ReactNode) => (typeof t === 'string' ? t.replace(/([）」』】〕]) +(?=\d)/g, '$1') : t);
  if (!Array.isArray(meta)) return tidy(meta as React.ReactNode);
  const parts = (meta as readonly React.ReactNode[]).filter((m) => m != null && m !== false && m !== '');
  return parts.map((m, i) => (
    <React.Fragment key={i}>
      {i ? <SepDot tight={typeof parts[i - 1] === 'string' && CLOSE.test(parts[i - 1] as string)} /> : null}
      {tidy(m)}
    </React.Fragment>
  ));
}

const place = (b: BarPlace) =>
  ({
    '--bar-top': `${b.top}px`,
    '--bar-left': `${b.left}px`,
    '--bar-width': `${b.width}px`,
    '--bar-start': `${b.start}px`,
    '--bar-end': `${b.end}px`,
  }) as React.CSSProperties;

/** The top of a detail page: the record's title (or none when the top bar has it), its status, one line of facts, and
 *  its actions: one primary, a few outline buttons, and the rest in ⋯. On phones only the primary stays a button. */
export function PageHeader({ title, status, meta, primary, actions = [], more = [], changes, sticky, labels, className }: PageHeaderProps) {
  const shell = React.useContext(ShellTitle);
  const phone = useNarrow();
  devWarn(
    title && shell.title,
    'PageHeader',
    'the page title shows twice: AppShell has `title` and PageHeader has `title`. On a detail page, leave AppShell `title` out and give the record name to PageHeader.',
  );
  devWarn(actions.length > 3, 'PageHeader', `${actions.length} outline buttons crowd the header. Keep at most 3 in \`actions\` and put the rest in \`more\`.`);
  const folded: MenuItem[] = phone ? actions.map((a) => ({ label: a.label, icon: a.icon, onSelect: a.onClick, disabled: a.disabled })) : [];
  const menu = [...folded, ...more];
  const hasActions = !!primary || (!phone && actions.length > 0) || menu.length > 0;
  // On a phone the primary shares a row with the status and facts, so the title keeps its whole line; with only one of
  // the two, everything is one row.
  const beside = phone && !!primary;
  const split = beside && !!title && !!(status || meta);
  const state = status && changes?.length ? <Changes changes={changes}>{status}</Changes> : status;
  const actionsRef = React.useRef<HTMLDivElement>(null);
  const bar = useBar(actionsRef, !!sticky && !!primary);
  devWarn(sticky && !primary, 'PageHeader', '`sticky` keeps the primary action in reach, and there is no `primary`. Add one or remove `sticky`.');
  const buttons = (
    <>
      {phone
        ? null
        : actions.map((a) => (
            <Button key={a.label} icon={a.icon} onClick={a.onClick} disabled={a.disabled}>
              {a.label}
            </Button>
          ))}
      {primary ? (
        <Button variant="primary" icon={primary.icon} onClick={primary.onClick} disabled={primary.disabled}>
          {primary.label}
        </Button>
      ) : null}
      {menu.length ? <Menu items={menu} label={labels?.more || tr('更多操作')} /> : null}
    </>
  );
  return (
    <header className={cx('ui-pagehead', beside && (split ? 'is-split' : 'is-row'), !title && 'is-untitled', className)}>
      <div className="ui-pagehead-main">
        {title ? <h1 className="ui-pagehead-title">{title}</h1> : null}
        {status || meta ? (
          <div className="ui-pagehead-meta">
            {status ? <span className="ui-pagehead-status">{state}</span> : null}
            {meta ? <span className="ui-pagehead-facts">{facts(meta)}</span> : null}
          </div>
        ) : null}
      </div>
      {hasActions ? (
        <div ref={actionsRef} className="ui-pagehead-actions">
          {buttons}
        </div>
      ) : null}
      {bar ? (
        <div className="ui-pagehead-bar" style={place(bar)}>
          {title && (!phone || !status) ? <span className="ui-pagehead-bartitle">{title}</span> : null}
          {status ? <span className="ui-pagehead-status">{state}</span> : null}
          <div className="ui-pagehead-actions">{buttons}</div>
        </div>
      ) : null}
    </header>
  );
}

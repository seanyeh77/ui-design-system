import * as React from 'react';
import { Menu as Base } from '@base-ui/react/menu';
import { tr } from '../../i18n';
import { IconOf, type IconSource } from '../../icons/Icon';
import { cx } from '../../internal/util';
import { Dialog } from '../Dialog/Dialog';
import type { DangerConfirm } from '../Button/Button';
import { baseReason, useOpenState, type OpenStateProps } from '../../internal/open';
import { includeIcons } from '../../icons/store';
import phDotsThree from '../../icons/ph/dots-three';
import phCaretDown from '../../icons/ph/caret-down';

includeIcons(phDotsThree, phCaretDown);

interface MenuItemBase {
  /** A verb: 重新命名, 複製連結. */
  label: string;
  icon?: IconSource;
  /** Shown at the right, e.g. ⌘D. */
  shortcut?: string;
  disabled?: boolean;
  onSelect?: () => void;
}

export type MenuItem =
  | (MenuItemBase & { danger?: false })
  | (MenuItemBase & {
      /** Red, last, after a divider. Must be confirmed: onSelect runs after the dialog. */
      danger: true;
      confirm: DangerConfirm;
    });

export interface MenuProps extends OpenStateProps {
  /** The actions; danger ones go last, in red, and are confirmed. */
  items: MenuItem[];
  /** aria-label and tooltip of the ⋯ button. Default 「更多操作」. */
  label?: string;
  /** Default 'dots-three'. */
  icon?: IconSource;
  /** 'end' lines up right edges (default); flips when the menu would leave the window. */
  align?: 'end' | 'start';
  /** A text button instead of the ⋯ icon: the text and a down caret, e.g. the current role 「助教」 for a role switch.
   *  A top bar has at most one ⋯: every other menu there gets its own text or picture (an account's avatar). */
  text?: string;
  /** Your own button content instead of the ⋯ icon, e.g. an avatar; give label for its name. */
  trigger?: React.ReactNode;
  /** A line at the top of the menu, not selectable: who it is about (「王小明，助教」). */
  header?: React.ReactNode;
  /** Where the menu opens: 'bottom' (default) or 'top' (at the foot of a sidebar). */
  side?: 'bottom' | 'top';
  /** Extra class on the ⋯ button. */
  triggerClassName?: string;
}

/** The ⋯ button and its list of actions. Danger items go last, in red, after a divider, and are confirmed. */
export function Menu({
  items,
  label,
  icon = 'dots-three',
  align = 'end',
  text,
  trigger,
  header,
  side = 'bottom',
  triggerClassName,
  open: openProp,
  defaultOpen,
  onOpenChange,
}: MenuProps) {
  const [open, setOpen] = useOpenState({ open: openProp, defaultOpen, onOpenChange });
  const [asking, setAsking] = React.useState<Extract<MenuItem, { danger: true }> | null>(null);
  const normal = items.filter((it) => !it.danger);
  const danger = items.filter((it): it is Extract<MenuItem, { danger: true }> => !!it.danger);
  const row = (it: MenuItem) => (
    <>
      {it.icon ? <IconOf icon={it.icon} size={16} /> : <span className="ui-menu-noicon" />}
      <span className="ui-menu-label">{it.label}</span>
      {it.shortcut ? <kbd className="ui-menu-kbd">{it.shortcut}</kbd> : null}
    </>
  );
  return (
    <>
      <Base.Root open={open} onOpenChange={(next, details) => setOpen(next, baseReason(details?.reason))}>
        {trigger != null ? (
          <Base.Trigger className={cx('ui-menu-trigger', 'is-custom', triggerClassName)} aria-label={label}>
            {trigger}
          </Base.Trigger>
        ) : text ? (
          <Base.Trigger className={cx('ui-menu-trigger', 'is-text', triggerClassName)} aria-label={label}>
            <span className="ui-menu-text">{text}</span>
            <IconOf icon="caret-down" size={16} />
          </Base.Trigger>
        ) : (
          <Base.Trigger className={cx('ui-iconbtn', 'ui-menu-trigger', triggerClassName)} aria-label={label || tr('更多操作')}>
            <IconOf icon={icon} size={20} />
          </Base.Trigger>
        )}
        <Base.Portal>
          <Base.Positioner className="ui-float is-panel" positionMethod="fixed" side={side} align={align} sideOffset={4}>
            <Base.Popup className="ui-menu">
              {header ? <div className="ui-menu-header">{header}</div> : null}
              {normal.map((it, i) => (
                <Base.Item key={i} disabled={it.disabled} className="ui-menu-item" onClick={() => it.onSelect?.()}>
                  {row(it)}
                </Base.Item>
              ))}
              {danger.length && normal.length ? <Base.Separator className="ui-menu-sep" /> : null}
              {danger.map((it, i) => (
                <Base.Item key={'d' + i} disabled={it.disabled} className="ui-menu-item is-danger" onClick={() => setAsking(it)}>
                  {row(it)}
                </Base.Item>
              ))}
            </Base.Popup>
          </Base.Positioner>
        </Base.Portal>
      </Base.Root>
      {danger.length ? (
        <Dialog
          open={!!asking}
          onOpenChange={(o) => !o && setAsking(null)}
          title={asking ? (asking.confirm?.title ?? tr('{label}？', { label: asking.label })) : ''}
          tone="danger"
          confirmLabel={asking?.confirm?.confirmLabel ?? asking?.label ?? ''}
          onConfirm={() => {
            const it = asking;
            setAsking(null);
            it?.onSelect?.();
          }}
        >
          {asking?.confirm?.body}
        </Dialog>
      ) : null}
    </>
  );
}

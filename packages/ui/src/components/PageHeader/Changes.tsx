import * as React from 'react';
import { tr } from '../../i18n';
import { Icon } from '../../icons/Icon';
import { includeIcons } from '../../icons/store';
import phCaretDown from '../../icons/ph/caret-down';
import { FloatingPanel } from '../../internal/FloatingPanel';

includeIcons(phCaretDown);

/** One change that is saved but not public yet. */
export interface PageHeaderChange {
  /** The field's label: 「預估時間」. */
  label: string;
  /** The public value now; leave it out when the field was empty. */
  from?: string;
  /** The new value; leave it out when it was emptied. Without from and to, only the label shows. */
  to?: string;
  /** The field's `name`: choosing the change scrolls to that field and focuses it. */
  name?: string;
  /** Before the jump, e.g. to open the tab the field is in. */
  onSelect?: () => void;
}

const FOCUSABLE = 'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** The control of the field with this name; for a picker, whose named input is hidden, the control people use. */
function control(name: string): HTMLElement | null {
  const el = document.querySelector<HTMLElement>(`[name="${CSS.escape(name)}"]`);
  if (!el) return null;
  const hidden = (el instanceof HTMLInputElement && el.type === 'hidden') || el.getAttribute('aria-hidden') === 'true';
  return hidden ? (el.closest('.ui-field, .ui-select')?.querySelector<HTMLElement>(FOCUSABLE) ?? null) : el;
}

/** The status as a button that lists the changes. */
export function Changes({ changes, children }: { changes: readonly PageHeaderChange[]; children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const jumping = React.useRef(false);
  const choose = (c: PageHeaderChange) => {
    jumping.current = !!c.name;
    setOpen(false);
    c.onSelect?.();
    if (!c.name) return;
    const { name } = c;
    // After the panel closed, and after what onSelect opened is on the page.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const el = control(name);
        el?.focus({ preventScroll: true });
        el?.scrollIntoView?.({ block: 'center' });
      }),
    );
  };
  return (
    <FloatingPanel
      open={open}
      onOpenChange={(o) => {
        jumping.current = false;
        setOpen(o);
      }}
      returnFocus={() => !jumping.current}
      sideOffset={12}
      className="ui-pagehead-changes"
      aria-label={tr('還沒更新的變更')}
      trigger={
        <button type="button" className="ui-pagehead-changesbtn">
          {children}
          <Icon name="caret-down" size={16} />
        </button>
      }
    >
      {changes.map((c, i) => (
        <button key={i} type="button" className="ui-pagehead-change" onClick={() => choose(c)}>
          <span className="ui-pagehead-changename">{c.label}</span>
          {c.from != null || c.to != null ? (
            <span className="ui-pagehead-changevals">
              <span>{c.from || tr('空白')}</span> {tr('改成')} <b>{c.to || tr('空白')}</b>
            </span>
          ) : null}
        </button>
      ))}
    </FloatingPanel>
  );
}

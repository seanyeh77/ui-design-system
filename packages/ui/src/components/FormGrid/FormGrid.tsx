import type * as React from 'react';
import { cx } from '../../internal/util';

export interface FormGridProps {
  /** The fields, one under another. Fields that are one thing (a start and an end date) go in a FormRow. */
  children?: React.ReactNode;
  /** The form's buttons, at the right end under the fields: 「取消」, then the primary 「儲存」 last. */
  actions?: React.ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/** Form layout: the fields one under another, at most 560 px wide, with the buttons at the right under them. */
export function FormGrid({ children, actions, className }: FormGridProps) {
  return (
    <div className={cx('ui-formgrid', className)}>
      <div className="ui-formgrid-in">
        {children}
        {actions ? <div className="ui-formgrid-actions">{actions}</div> : null}
      </div>
    </div>
  );
}

export interface FormRowProps {
  /** Two or three short fields that are one thing: 開始日期 and 結束日期, 縣市 and 區. */
  children?: React.ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/** Inside a FormGrid: fields that are one thing, side by side with equal widths; one under another when the form is
 *  narrower than 480 px (phones, a Drawer). */
export function FormRow({ children, className }: FormRowProps) {
  return <div className={cx('ui-formrow', className)}>{children}</div>;
}

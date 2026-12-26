import * as React from 'react';
import { CHECK, Icon } from '../icons/Icon';
import { tr } from '../i18n';
import { FloatingPanel } from './FloatingPanel';
import { cx, useCut } from './util';
import { includeIcons } from '../icons/store';
import phWarningCircle from '../icons/ph/warning-circle';
import { codeText } from '../components/InlineCode/InlineCode';

includeIcons(phWarningCircle);

/** The props every form field shares (TextField, TextArea, Select, MultiSelect, DatePicker, DateRangePicker). */
export interface FieldProps {
  /** Above the field, always visible, and the field's accessible name. Never only a placeholder. */
  label: string;
  /** Hides the label from sight (a search box in a toolbar); screen readers still read it. */
  hideLabel?: boolean;
  /** One short line under the field; `backticks` are code. */
  hint?: string;
  /** What is wrong, in about 12 characters: 「已經有人使用」; how to fill it in is the `hint`, which stays. Red border, a
   *  warning icon and this line beside the label; one line, cut with 「…」, and a press shows all of it. With hideLabel it
   *  takes the hint's place under the field. Set it when the field is left or the form is sent (useFormErrors does
   *  both). `backticks` are code. */
  error?: string;
  /** Red asterisk after the label; screen readers hear 「必填」. */
  required?: boolean;
  /** Grayed out and skipped by Tab. */
  disabled?: boolean;
  /** Form field name: the value is sent with a native form. */
  name?: string;
}

/** Joins aria-describedby ids, dropping empty ones. */
export const describedBy = (...ids: (string | undefined | null | false)[]): string | undefined => ids.filter(Boolean).join(' ') || undefined;

/** A field's label above it, with the red asterisk when required. A <label> when it names one input, otherwise a <span>. */
/** Inside a SettingsRow: the row's text is the field's visible name, so a field's own label is kept for screen
 *  readers only (no second 「主題」 beside the row's). */
export const InSettingsRow = React.createContext(false);

export function FieldLabel({
  htmlFor,
  id,
  required,
  hidden,
  children,
}: {
  htmlFor?: string;
  id?: string;
  required?: boolean;
  /** Visually hidden, still read (FieldProps.hideLabel). */
  hidden?: boolean;
  children: React.ReactNode;
}) {
  const Tag = htmlFor ? 'label' : 'span';
  const inRow = React.useContext(InSettingsRow);
  return (
    <Tag htmlFor={htmlFor} id={id} className={cx('ui-field-label', (hidden || inRow) && 'ui-visually-hidden')}>
      {children}
      {required ? (
        <span className="ui-req" aria-hidden="true">
          {' *'}
        </span>
      ) : null}
    </Tag>
  );
}

/** The mark inside a check box: a drawn check, a dash for 'mixed', or nothing. The check draws itself only when it
 *  turns on after mount, never when a list or menu opens with it already on. */
export function CheckMark({ v }: { v: boolean | 'mixed' }) {
  const [prev, setPrev] = React.useState(v);
  const [draw, setDraw] = React.useState(false);
  if (prev !== v) {
    setPrev(v);
    setDraw(v === true);
  }
  if (v === 'mixed') return <span className="ui-check-dash" />;
  if (!v) return null;
  return (
    <svg
      className={cx(draw && 'ui-draw')}
      width={14}
      height={14}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={CHECK} />
    </svg>
  );
}

/** The error mark inside a field with an error: a red warning circle at the field's right end (TextField and every other
 *  field type, so an error always shows the red border and this icon). `inline` sits in a flex row before the field's
 *  own trailing button (show password, calendar, caret) instead of over the input. */
export function FieldErrorIcon({ inline }: { inline?: boolean }) {
  return <Icon name="warning-circle" className={cx('ui-field-icon', inline && 'is-inline')} />;
}

/** Inside it, field errors are not alerts: the form moves focus to the first invalid field on submit, which reads its
 *  error through aria-describedby (several alerts at once would interrupt each other). */
export const QuietErrors = React.createContext(false);

/** One error node, keyed by its text: a new error is a new alert node, announced once. */
function errorNode(id: string, error: string, className?: string, quiet?: boolean, ref?: React.Ref<HTMLDivElement>) {
  return (
    <div key={error} ref={ref} id={id} className={cx('ui-field-error', className)} role={quiet ? undefined : 'alert'}>
      {codeText(error)}
    </div>
  );
}

/** The line under a field without a label row of its own: the error (cause and fix) when there is one, otherwise the
 *  hint. The hint never announces. */
export function FieldMessage({ id, error, hint, className }: { id: string; error?: string; hint?: React.ReactNode; className?: string }) {
  const quiet = React.useContext(QuietErrors);
  if (error) return errorNode(id, error, className, quiet);
  return hint ? (
    <div id={id} className={cx('ui-field-hint', className)}>
      {codeText(hint)}
    </div>
  ) : null;
}

/** The error beside the label, always one line, so it never moves the fields below. Cut with 「…」 when it is too long:
 *  a press shows all of it in a panel over the page. Screen readers always get the whole text. */
function LabelError({ id, error }: { id: string; error: string }) {
  const quiet = React.useContext(QuietErrors);
  const ref = React.useRef<HTMLDivElement>(null);
  const cut = useCut(ref, error);
  const [open, setOpen] = React.useState(false);
  return (
    <div className="ui-field-errorbox">
      {errorNode(id, error, undefined, quiet, ref)}
      {cut || open ? (
        <FloatingPanel
          open={open}
          onOpenChange={setOpen}
          className="ui-field-errorfull"
          aria-label={tr('完整的錯誤')}
          trigger={<button type="button" className="ui-field-errorbtn" aria-label={tr('顯示完整的錯誤')} />}
        >
          {codeText(error)}
        </FloatingPanel>
      ) : null}
    </div>
  );
}

/** Where a field's hint and error go. The error sits beside the label and the hint stays under the field, so an error
 *  changes no height. With a hidden label there is no such row: the error takes the hint's place under the field. */
export function useFieldText(base: string, { error, hint, hideLabel }: { error?: string; hint?: React.ReactNode; hideLabel?: boolean }) {
  const inRow = React.useContext(InSettingsRow);
  const beside = !(hideLabel || inRow);
  const errId = base + '-err';
  const hintId = base + '-hint';
  const under = beside || !error;
  return {
    /** The ids for the control's aria-describedby: the error first, then the hint. */
    ids: describedBy(error && errId, under && !!hint && hintId),
    /** Pass to FieldHead. */
    error: beside && error ? <LabelError id={errId} error={error} /> : null,
    /** Under the field. */
    message: under ? <FieldMessage id={hintId} hint={hint} /> : <FieldMessage id={errId} error={error} />,
  };
}

/** The row above a field: its label, the error beside it, and something at the right end (labelEnd). */
export function FieldHead({ error, end, children }: { error?: React.ReactNode; end?: React.ReactNode; children: React.ReactNode }) {
  if (!error && !end) return children;
  return (
    <div className="ui-field-labelrow">
      {children}
      {error}
      {end ? <span className="ui-field-labelend">{end}</span> : null}
    </div>
  );
}

import * as React from 'react';
import { tr } from '../../i18n';
import { Icon } from '../../icons/Icon';
import { includeIcons } from '../../icons/store';
import phEye from '../../icons/ph/eye';
import phEyeSlash from '../../icons/ph/eye-slash';
import { cx } from '../../internal/util';
import { Options, OptionsButton, OptionsInput, type TextFieldOption } from './Options';
import { describedBy, FieldErrorIcon, FieldHead, FieldLabel, type FieldProps, useFieldText } from '../../internal/Field';

includeIcons(phEye, phEyeSlash);

export interface TextFieldProps
  extends FieldProps, Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'name' | 'required' | 'disabled' | 'prefix'> {
  /** The text. */
  value?: string;
  /** Muted text inside the box before the value, e.g. 「NT$」 or 「https://」. */
  prefix?: string;
  /** Muted text inside the box at its end, e.g. 「元」 or 「.example.com」. */
  suffix?: string;
  /** The value's unit, muted, right after the typed text (「12 GB」), or after the placeholder while empty. */
  unit?: string;
  /** Common values, offered in a list under the field: { value: '60', label: '60 分（1 小時）' }. A shortcut, not a limit:
   *  any other text can still be typed. A choice puts its value in the field and calls onChange. */
  options?: TextFieldOption[];
  /** At the right end of the label's line, e.g. a short Link 「怎麼取得」. It takes room from the error. */
  labelEnd?: React.ReactNode;
  /** Receives the new text, then the native event: onChange={(v) => setName(v)}. */
  onChange?: (value: string, event: React.ChangeEvent<HTMLInputElement>) => void;
  /** The underlying <input>. */
  ref?: React.Ref<HTMLInputElement>;
}

/** A labelled one-line input with a hint under it and its error beside the label. type="password" has a button that shows the text. */
export function TextField({
  label,
  hideLabel,
  hint,
  error,
  id,
  className,
  required,
  disabled,
  onChange,
  prefix,
  suffix,
  unit,
  options,
  labelEnd,
  ...native
}: TextFieldProps) {
  const auto = React.useId();
  const fieldId = id || auto;
  const text = useFieldText(fieldId, { error, hint, hideLabel });
  // Uncontrolled with a unit or options: the typed text, so the unit follows it and the list marks it.
  const [typed, setTyped] = React.useState(String(native.defaultValue ?? ''));
  const password = native.type === 'password';
  const [show, setShow] = React.useState(false);
  const listed = !!options && !password;
  const [open, setOpen] = React.useState(false);
  const box = React.useRef<HTMLDivElement>(null);
  const affixed = !!(prefix || suffix || unit || password || listed);
  const tracked = (!!unit || listed) && native.value === undefined;
  // Screen readers hear the prefix, suffix and unit with the field's description.
  const affixIds = [prefix && fieldId + '-pre', unit && fieldId + '-unit', suffix && fieldId + '-suf'];
  const { value: _value, defaultValue: _defaultValue, ...unvalued } = native;
  const inputProps = {
    type: 'text',
    // A shown password is still no text to correct or capitalize.
    ...(password ? { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false } : null),
    // The browser's own suggestions would cover the list. The label by id: Base UI hides the page around an open list from
    // screen readers, and a hidden <label> names its input only when referenced.
    ...(listed ? { autoComplete: 'off', 'aria-labelledby': native['aria-label'] ? undefined : fieldId + '-label', ...unvalued } : native),
    ...(password && show ? { type: 'text' } : null),
    required,
    disabled,
    id: fieldId,
    className: 'ui-input',
    onChange:
      onChange || tracked || listed
        ? (e: React.ChangeEvent<HTMLInputElement>) => {
            if (tracked) setTyped(e.target.value);
            if (listed) setOpen(false);
            onChange?.(e.target.value, e);
          }
        : undefined,
    'aria-invalid': error ? true : native['aria-invalid'],
    // Your own description first, then the prefix, unit and suffix, then the error and the hint.
    'aria-describedby': describedBy(native['aria-describedby'], ...affixIds, text.ids),
  };
  const input = listed ? <OptionsInput {...inputProps} /> : <input {...inputProps} />;
  const shown = String(native.value ?? typed) || native.placeholder || '';
  const labelEl = (
    <FieldLabel id={listed ? fieldId + '-label' : undefined} htmlFor={fieldId} required={required} hidden={hideLabel}>
      {label}
    </FieldLabel>
  );
  const frame = (
    <div
      ref={box}
      className={cx('ui-field-box', affixed && 'has-affix')}
      // A press on the frame outside the input (the prefix, suffix or unit text) focuses the input, as a click on
      // the label does; preventDefault keeps the focus from going to the body first.
      onMouseDown={(e) => {
        const box = e.currentTarget.querySelector('input');
        if (!box || disabled || e.button !== 0 || e.target === box || (e.target as Element).closest('button')) return;
        e.preventDefault();
        box.focus();
      }}
    >
      {prefix ? (
        <span id={fieldId + '-pre'} className="ui-field-affix">
          {prefix}
        </span>
      ) : null}
      {/* One structure with and without a unit: another parent would make React build the input anew, and a unit that comes
          with the first character would send the caret to the start. */}
      <span className={unit ? 'ui-field-unitwrap' : 'ui-field-nounit'}>
        {input}
        {unit ? (
          <>
            {/* The unit sits after the text: an invisible copy of the text pushes it there. */}
            <span className="ui-field-unitline" aria-hidden="true">
              <span className="ui-field-mirror">{shown}</span>
              <span className="ui-field-affix">{(shown ? '\u00a0' : '') + unit}</span>
            </span>
            <span id={fieldId + '-unit'} className="ui-visually-hidden">
              {unit}
            </span>
          </>
        ) : null}
      </span>
      {suffix ? (
        <span id={fieldId + '-suf'} className="ui-field-affix">
          {suffix}
        </span>
      ) : null}
      {error ? <FieldErrorIcon inline={affixed} /> : null}
      {password ? (
        // One name, and pressed or not: 「顯示密碼，已按下」.
        <button
          type="button"
          className="ui-datefield-btn ui-field-eye"
          aria-label={tr('顯示密碼')}
          aria-pressed={show}
          disabled={disabled}
          onClick={() => setShow(!show)}
        >
          <Icon name={show ? 'eye-slash' : 'eye'} size={18} />
        </button>
      ) : null}
      {listed && options.length ? <OptionsButton /> : null}
    </div>
  );
  return (
    <div className={cx('ui-field', error && 'has-error', disabled && 'is-disabled', className)}>
      <FieldHead error={text.error} end={labelEnd}>
        {labelEl}
      </FieldHead>
      {listed ? (
        <Options
          options={options}
          value={String(native.value ?? typed)}
          label={label}
          unit={unit}
          open={open}
          setOpen={setOpen}
          box={box}
          disabled={disabled}
          readOnly={native.readOnly}
          required={required}
        >
          {frame}
        </Options>
      ) : (
        frame
      )}
      {text.message}
    </div>
  );
}

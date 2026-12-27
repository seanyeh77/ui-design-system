import * as React from 'react';
import { Autocomplete } from '@base-ui/react/autocomplete';
import { tr } from '../../i18n';
import { Icon } from '../../icons/Icon';
import { includeIcons } from '../../icons/store';
import phCaretDown from '../../icons/ph/caret-down';
import phCheck from '../../icons/ph/check';
import { cx } from '../../internal/util';

includeIcons(phCaretDown, phCheck);

export interface TextFieldOption {
  /** The text it puts in the field. */
  value: string;
  /** What the list shows, when it says more than the value: 「60 分（1 小時）」. Default: the value and the unit. */
  label?: string;
}

/** Writes text into an input the way typing does: the field's own onChange runs with a real change event, also when the
 *  field is uncontrolled. */
function fill(input: HTMLInputElement | null, text: string) {
  if (!input) return;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, text);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

interface OptionsProps {
  options: TextFieldOption[];
  value: string;
  label?: string;
  unit?: string;
  open: boolean;
  setOpen: (open: boolean) => void;
  box: React.RefObject<HTMLDivElement | null>;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  children: React.ReactNode;
}

/** A TextField's common values: the list under the field's frame. children: the frame, with OptionsInput and
 *  OptionsButton in it. */
export function Options({ options, value, label, unit, open, setOpen, box, disabled, readOnly, required, children }: OptionsProps) {
  return (
    <Autocomplete.Root
      items={options}
      // Every option whatever is typed: the list is a shortcut, not a search.
      mode="none"
      itemToStringValue={(o: TextFieldOption) => o.value}
      value={value}
      // Typing goes through the input's own onChange. Not passed on: Escape on a closed list, which would clear the field.
      onValueChange={(text, details) => {
        if (details.reason === 'item-press') fill(box.current?.querySelector('input') ?? null, text);
      }}
      open={open}
      onOpenChange={(next, details) => {
        // Typing a value of one's own does not bring the list over the fields below.
        if (next && (details.reason === 'input-change' || readOnly || !options.length)) return;
        setOpen(next);
      }}
      openOnInputClick
      disabled={disabled}
      readOnly={readOnly}
      required={required}
    >
      {children}
      <Autocomplete.Portal>
        <Autocomplete.Positioner className="ui-select-positioner" positionMethod="fixed" align="start" sideOffset={6} anchor={box}>
          <Autocomplete.Popup className="ui-select-menu">
            <Autocomplete.List aria-label={label}>
              {(o: TextFieldOption) => {
                const on = o.value === value.trim();
                return (
                  <Autocomplete.Item key={o.value} value={o} aria-selected={on} className={cx('ui-select-opt', on && 'is-on')}>
                    <span>{o.label ?? (unit ? `${o.value}\u00a0${unit}` : o.value)}</span>
                    {on ? <Icon name="check" size={16} /> : null}
                  </Autocomplete.Item>
                );
              }}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  );
}

export const OptionsInput = Autocomplete.Input;

/** The caret at the field's end, where Select has its own. */
export function OptionsButton() {
  return (
    <Autocomplete.Trigger className="ui-datefield-btn ui-field-eye ui-field-caret" aria-label={tr('常用值')}>
      <Icon name="caret-down" size={16} className="ui-select-chev" />
    </Autocomplete.Trigger>
  );
}

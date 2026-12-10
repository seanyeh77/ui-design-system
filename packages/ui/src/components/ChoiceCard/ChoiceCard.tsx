import * as React from 'react';
import { cx, digits } from '../../internal/util';
import { devWarn } from '../../internal/dev';
import { useRovingRadio } from '../../internal/roving';
import { CHECK } from '../../icons/Icon';
import { InfoLine } from '../InfoLine/InfoLine';

export interface ChoiceCardOption<V extends string = string> {
  /** What the group's value becomes when this card is picked. */
  value: V;
  /** The option's name, semibold: 「Python」「進階」. */
  title: string;
  /** One or two lines that explain it, muted. */
  description?: React.ReactNode;
  /** Specs in one line, joined by a drawn dot, digits in Geist Mono: ['時間上限 1 倍', '記憶體 256 MB']. */
  meta?: string[];
  /** A small note beside the title in the accent text color, e.g. 「推薦」. */
  note?: string;
  /** Can't be picked: faded and passed over by the arrow keys. Give `reason`. */
  disabled?: boolean;
  /** Why it can't be picked, written on the card: 「這一題不支援 Go」. */
  reason?: string;
}

interface ChoiceCardBase<V extends string> {
  /** Controlled: the chosen value. */
  value?: V;
  /** Uncontrolled: the value chosen at first; the group then keeps its own state. */
  defaultValue?: V;
  /** Receives the chosen value, then the event (a click or the arrow key that picked it). */
  onChange?: (value: V, event: React.SyntheticEvent<HTMLButtonElement>) => void;
  /** 2 to 6 cards, all visible. Options without a description use RadioGroup. */
  options: ChoiceCardOption<V>[];
  /** The whole group grayed out and skipped by Tab. */
  disabled?: boolean;
  /** Form field name: the chosen value is sent with a native form. */
  name?: string;
  /** Extra class on the root element. */
  className?: string;
}

export type ChoiceCardProps<V extends string = string> = ChoiceCardBase<V> &
  (
    | {
        /** Shown above the cards and used as the group's name. */
        label: string;
        /** Not with label: the visible label is the name. */
        'aria-label'?: never;
      }
    | {
        label?: never;
        /** The group's name when no label is shown. */
        'aria-label': string;
      }
  );

/** One choice out of a few cards, each with a line or two of explanation (language, difficulty, plan). Keyboard and
 *  value as RadioGroup: one Tab stop on the chosen card, the arrow keys move and pick. */
export function ChoiceCard<V extends string = string>({
  label,
  value,
  defaultValue,
  onChange,
  options,
  disabled,
  name,
  className,
  ...aria
}: ChoiceCardProps<V>) {
  const id = React.useId();
  const [own, setOwn] = React.useState<V | undefined>(defaultValue);
  const cur = value !== undefined ? value : own;
  devWarn(options.length > 6, 'ChoiceCard', `${options.length} cards are too many to compare. Keep 2 to 6, or use Select.`);
  devWarn(
    () => options.some((o) => o.disabled && !o.reason),
    'ChoiceCard',
    () => `"${options.find((o) => o.disabled && !o.reason)?.title}" is disabled without a reason. Pass reason: why it can't be picked.`,
  );
  devWarn(() => options.every((o) => !o.description && !o.meta?.length), 'ChoiceCard', 'No card has a description or meta. Plain options use RadioGroup.');
  const enabled = options.map((o) => !(disabled || o.disabled));
  const selected = options.findIndex((o) => o.value === cur);
  const tabStop = selected >= 0 && enabled[selected] ? selected : enabled.indexOf(true);
  const pick = (i: number, e: React.SyntheticEvent<HTMLButtonElement>) => {
    if (value === undefined) setOwn(options[i].value);
    onChange?.(options[i].value, e);
  };
  const lastKey = React.useRef<React.SyntheticEvent<HTMLButtonElement> | null>(null);
  const roving = useRovingRadio(
    options.length,
    (i) => lastKey.current && pick(i, lastKey.current),
    (i) => enabled[i],
  );
  return (
    <div
      role="radiogroup"
      aria-labelledby={label ? id + 'l' : undefined}
      aria-label={label ? undefined : aria['aria-label']}
      aria-disabled={disabled || undefined}
      className={cx('ui-choices', className)}
    >
      {label ? (
        <div id={id + 'l'} className="ui-field-label">
          {label}
        </div>
      ) : null}
      <div className="ui-choices-grid">
        {options.map((o, i) => {
          const on = cur === o.value;
          const off = !enabled[i];
          const k = id + i;
          const reason = o.disabled && o.reason;
          const described = [o.note && k + 'n', o.description != null && k + 'd', o.meta?.length && k + 'm', reason && k + 'r'].filter(Boolean).join(' ');
          return (
            <button
              key={o.value}
              ref={roving.ref(i)}
              type="button"
              role="radio"
              aria-checked={on}
              aria-labelledby={k + 't'}
              aria-describedby={described || undefined}
              tabIndex={i === tabStop ? 0 : -1}
              disabled={off}
              className={cx('ui-choice', on && 'is-on')}
              onClick={(e) => pick(i, e)}
              onKeyDown={(e) => {
                lastKey.current = e;
                roving.onKeyDown(i)(e);
              }}
            >
              <span className="ui-choice-head">
                <span id={k + 't'} className="ui-choice-title">
                  {o.title}
                </span>
                {o.note ? (
                  <span id={k + 'n'} className="ui-choice-note">
                    {o.note}
                  </span>
                ) : null}
              </span>
              {o.description != null ? (
                <span id={k + 'd'} className="ui-choice-desc">
                  {o.description}
                </span>
              ) : null}
              {o.meta?.length ? (
                <span id={k + 'm'} className="ui-choice-meta">
                  <InfoLine items={o.meta.map((m) => digits(m))} />
                </span>
              ) : null}
              {reason ? (
                <span id={k + 'r'} className="ui-choice-reason">
                  {reason}
                </span>
              ) : null}
              {on ? (
                <span className="ui-choice-check" aria-hidden="true">
                  <svg
                    width={14}
                    height={14}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={3.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={CHECK} />
                  </svg>
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      {name ? <input type="hidden" name={name} value={cur ?? ''} /> : null}
    </div>
  );
}

import * as React from 'react';
import { Slider as BaseSlider } from '@base-ui/react/slider';
import { cx } from '../../internal/util';
import { FieldHead, FieldLabel, type FieldProps, useFieldText } from '../../internal/Field';
import { devWarn } from '../../internal/dev';

export interface SliderProps extends Pick<FieldProps, 'label' | 'hideLabel' | 'hint' | 'disabled' | 'name'> {
  /** The number now. */
  value: number;
  /** Receives the new number while the thumb moves. */
  onChange?: (value: number) => void;
  /** Receives the number once, when the thumb is let go or a key is pressed: save here. */
  onCommit?: (value: number) => void;
  /** The number at the left end. Default 0. */
  min?: number;
  /** The number at the right end. Default 100. */
  max?: number;
  /** The distance between two numbers it can stop at. Default 1. */
  step?: number;
  /** After the number, with a space: 'px', '%'. */
  unit?: string;
  /** The whole text of a number instead of number and unit: (v) => `${v / 60} 小時`. Screen readers read it too. */
  format?: (value: number) => string;
  /** Extra class on the root element. */
  className?: string;
}

/** Pick a number by feel along a line (volume, size, opacity). The fill always ends at the middle of the thumb. */
export function Slider({
  label,
  hideLabel,
  hint,
  disabled,
  name,
  value,
  onChange,
  onCommit,
  min = 0,
  max = 100,
  step = 1,
  unit,
  format,
  className,
}: SliderProps) {
  const id = React.useId();
  const text = useFieldText(id, { hint, hideLabel });
  devWarn(!(max > min), 'Slider', `max (${max}) must be larger than min (${min}).`);
  const say = (v: number) => (format ? format(v) : unit ? `${v} ${unit}` : String(v));
  // As wide as its longest end, so the line does not change length while the number does.
  const widest = Math.max(say(min).length, say(max).length, say(value).length);
  const number = (
    <span className="ui-slider-value" style={{ minWidth: `${widest}ch` }} aria-hidden="true">
      {say(value)}
    </span>
  );
  return (
    <div className={cx('ui-field ui-slider', hideLabel && 'is-bare', disabled && 'is-disabled', className)}>
      <FieldHead end={hideLabel ? undefined : number}>
        <FieldLabel id={id} hidden={hideLabel}>
          {label}
        </FieldLabel>
      </FieldHead>
      <div className="ui-slider-row">
        <BaseSlider.Root
          className="ui-slider-root"
          value={value}
          onValueChange={(v) => onChange?.(v)}
          onValueCommitted={(v) => onCommit?.(v as number)}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          name={name}
        >
          <BaseSlider.Control className="ui-slider-control">
            <BaseSlider.Track className="ui-slider-track">
              <BaseSlider.Indicator className="ui-slider-fill" />
              <BaseSlider.Thumb className="ui-slider-thumb" aria-labelledby={id} aria-describedby={text.ids} getAriaValueText={(_text, v) => say(v)} />
            </BaseSlider.Track>
          </BaseSlider.Control>
        </BaseSlider.Root>
        {hideLabel ? number : null}
      </div>
      {text.message}
    </div>
  );
}

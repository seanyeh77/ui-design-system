import * as React from 'react';
import { browserKey, cx, reduced, watchSize } from '../../internal/util';
import { FieldLabel, type FieldProps, useFieldText } from '../../internal/Field';
import { devWarn } from '../../internal/dev';

export interface WheelOption<V extends string = string> {
  value: V;
  /** The row's text. It wraps when it is long: the row grows. */
  label: string;
  /** A smaller line under it; only the rows that have one are taller. */
  detail?: string;
}

export interface WheelPickerProps<V extends string = string> extends Pick<FieldProps, 'label' | 'hideLabel' | 'hint' | 'disabled' | 'name'> {
  /** The chosen value: the row in the middle. */
  value: V;
  /** Receives the row that came to rest in the middle. */
  onChange?: (value: V) => void;
  /** The rows in their natural order. */
  options: WheelOption<V>[];
  /** Height of the wheel (px). Default 200. */
  height?: number;
  /** Extra class on the root element. */
  className?: string;
}

/** Rows a Page Up or Page Down goes. */
const PAGE = 5;
/** How long the wheel has not moved (ms) before it counts as at rest, in browsers without scrollend. */
const REST = 140;
/** Letters typed within this time (ms) are one search. */
const TYPE = 600;

/** Turn to one of an ordered list (an hour, a size, a plan). Every row keeps the height of its own text, and the band
 *  in the middle takes the height of the row under it. */
export function WheelPicker<V extends string = string>({
  label,
  hideLabel,
  hint,
  disabled,
  name,
  value,
  onChange,
  options,
  height = 200,
  className,
}: WheelPickerProps<V>) {
  const id = React.useId();
  const text = useFieldText(id, { hint, hideLabel });
  const list = React.useRef<HTMLDivElement>(null);
  const band = React.useRef<HTMLDivElement>(null);
  // Each row's middle (px from the top of the first row) and height, measured.
  const rows = React.useRef<{ mid: number; h: number }[]>([]);
  // The row a key, a click or a new value is scrolling to; the rows passed on the way are not chosen.
  const aim = React.useRef<number | null>(null);
  const typed = React.useRef({ text: '', at: 0 });
  const found = options.findIndex((o) => o.value === value);
  const at = Math.max(0, found);
  devWarn(found < 0 && options.length > 0, 'WheelPicker', `value "${value}" is not one of the options, so the first row shows. Pass one of them.`);
  const [near, setNear] = React.useState(at);
  // Goes up when the wheel comes to rest: a value the page did not take turns the wheel back.
  const [rests, setRests] = React.useState(0);

  /** Draws the wheel where it is scrolled to, and returns the row in the middle. */
  const draw = React.useCallback(() => {
    const el = list.current;
    const all = rows.current;
    if (!el || !all.length) return 0;
    // The middle of the first row is in the middle of the wheel at scrollTop 0.
    const mid = all[0].mid + el.scrollTop;
    const radius = el.clientHeight / 2;
    let best = 0;
    all.forEach((r, i) => {
      if (Math.abs(r.mid - mid) < Math.abs(all[best].mid - mid)) best = i;
      const face = el.children[i]?.firstElementChild as HTMLElement | null;
      if (!face) return;
      // On a cylinder as wide as the wheel is high: a row d px along its surface shows at radius × sin, cos as high.
      const angle = (r.mid - mid) / radius;
      const hidden = Math.abs(angle) >= Math.PI / 2;
      // Not visibility: a screen reader still reads the names of the rows round the back.
      face.style.opacity = hidden ? '0' : '';
      face.style.transform =
        hidden || !angle ? '' : `translateY(${(radius * Math.sin(angle) - angle * radius).toFixed(2)}px) scaleY(${Math.cos(angle).toFixed(4)})`;
    });
    // Between two rows the band has a height between theirs.
    const next = all[best + (mid > all[best].mid ? 1 : -1)];
    const part = next ? Math.min(1, Math.abs((mid - all[best].mid) / (next.mid - all[best].mid))) : 0;
    if (band.current) band.current.style.height = `${(all[best].h + (next ? (next.h - all[best].h) * part : 0)).toFixed(2)}px`;
    setNear(best);
    return best;
  }, []);

  const turnTo = React.useCallback(
    (i: number, smooth: boolean) => {
      const el = list.current;
      const all = rows.current;
      if (!el || !all[i]) return;
      const top = all[i].mid - all[0].mid;
      if (Math.abs(el.scrollTop - top) < 1) {
        aim.current = null;
        draw();
        return;
      }
      aim.current = i;
      if (typeof el.scrollTo === 'function') el.scrollTo({ top, behavior: smooth && !reduced() ? 'smooth' : 'instant' });
      else el.scrollTop = top;
    },
    [draw],
  );

  const latest = React.useRef({ at, value, options, onChange });
  React.useLayoutEffect(() => {
    latest.current = { at, value, options, onChange };
  });

  // Measures again when the wheel or a row changes size (a loaded font, a narrower column), keeping the chosen row.
  React.useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    return watchSize(
      el,
      () => {
        const first = el.children[0] as HTMLElement | undefined;
        if (!first) return;
        const last = el.lastElementChild as HTMLElement;
        el.style.paddingTop = `${(el.clientHeight - first.offsetHeight) / 2}px`;
        el.style.paddingBottom = `${(el.clientHeight - last.offsetHeight) / 2}px`;
        rows.current = ([...el.children] as HTMLElement[]).map((r) => ({ mid: r.offsetTop - first.offsetTop + r.offsetHeight / 2, h: r.offsetHeight }));
        turnTo(latest.current.at, false);
        draw();
      },
      el.children,
    );
  }, [options, height, draw, turnTo]);

  // To the chosen row: at once when it first shows, turning after that.
  const shown = React.useRef(false);
  React.useLayoutEffect(() => {
    turnTo(at, shown.current);
    shown.current = true;
  }, [at, rests, turnTo]);

  const rest = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(rest.current), []);
  const settled = () => {
    const i = draw();
    if (aim.current != null) {
      if (i === aim.current) aim.current = null;
      return;
    }
    const { options: all, value: now, onChange: tell } = latest.current;
    if (!all[i] || all[i].value === now) return;
    tell?.(all[i].value);
    setRests((n) => n + 1);
  };
  const latestSettled = React.useRef(settled);
  React.useLayoutEffect(() => {
    latestSettled.current = settled;
  });
  React.useEffect(() => {
    const el = list.current;
    if (!el) return;
    const end = () => latestSettled.current();
    el.addEventListener('scrollend', end);
    return () => el.removeEventListener('scrollend', end);
  }, []);

  const onScroll = () => {
    draw();
    if (typeof window === 'undefined' || 'onscrollend' in window) return;
    clearTimeout(rest.current);
    rest.current = setTimeout(() => latestSettled.current(), REST);
  };
  const choose = (i: number) => {
    const o = options[Math.min(options.length - 1, Math.max(0, i))];
    if (o && !disabled && o.value !== value) onChange?.(o.value);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (browserKey(e) || disabled) return;
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, PageDown: at + PAGE, PageUp: at - PAGE, Home: 0, End: options.length - 1 }[e.key];
    if (to != null) {
      e.preventDefault();
      choose(to);
    } else if (e.key.length === 1 && e.key !== ' ') {
      const t = typed.current;
      const now = Date.now();
      t.text = (now - t.at < TYPE ? t.text : '') + e.key.toLowerCase();
      t.at = now;
      const i = options.findIndex((o) => o.label.toLowerCase().startsWith(t.text));
      if (i >= 0) choose(i);
    }
  };
  // A finger or the mouse wheel takes over from a turn that is still running.
  const takeOver = () => {
    aim.current = null;
  };
  return (
    <div className={cx('ui-field ui-wheel', disabled && 'is-disabled', className)}>
      <FieldLabel id={id} hidden={hideLabel}>
        {label}
      </FieldLabel>
      <div className="ui-wheel-box" style={{ height }}>
        <div ref={band} className="ui-wheel-band" />
        <div
          ref={list}
          className="ui-wheel-list"
          role="listbox"
          tabIndex={disabled ? -1 : 0}
          aria-labelledby={id}
          aria-describedby={text.ids}
          aria-disabled={disabled || undefined}
          aria-activedescendant={options.length ? `${id}-${at}` : undefined}
          onScroll={onScroll}
          onWheel={takeOver}
          onTouchStart={takeOver}
          onKeyDown={onKeyDown}
        >
          {options.map((o, i) => (
            <div
              key={o.value}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === at}
              className={cx('ui-wheel-row', i === near && 'is-near')}
              onClick={() => choose(i)}
            >
              <div className="ui-wheel-face">
                <div>{o.label}</div>
                {o.detail ? <div className="ui-wheel-detail">{o.detail}</div> : null}
              </div>
            </div>
          ))}
        </div>
      </div>
      {name ? <input type="hidden" name={name} value={value} disabled={disabled} /> : null}
      {text.message}
    </div>
  );
}

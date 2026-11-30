import * as React from 'react';
import { dayAdd, dayOf, daysInMonth, firstWeekday, format, sameDay, today as todayOf, zoned } from '../../format';
import { tr } from '../../i18n';
import { Icon } from '../../icons/Icon';
import { browserKey, cx } from '../../internal/util';
import { devWarn } from '../../internal/dev';
import { includeIcons } from '../../icons/store';
import phCaretLeft from '../../icons/ph/caret-left';
import phCaretRight from '../../icons/ph/caret-right';

includeIcons(phCaretLeft, phCaretRight);

export interface DayState {
  selected?: boolean;
  inRange?: boolean;
  start?: boolean;
  end?: boolean;
  disabled?: boolean;
}

export interface CalendarProps {
  /** The month to show (any day in it). When it changes, the calendar moves there; the arrows still move freely and
   *  report with onMonthChange. */
  month?: Date | null;
  /** The month shown first, when month is not given. Default: this month. */
  defaultMonth?: Date | null;
  /** Called with the 1st of the month shown after the arrows, PageUp or PageDown change it. */
  onMonthChange?: (month: Date) => void;
  /** @deprecated use month (follows changes) or defaultMonth. */
  focus?: Date | null;
  /** Called with the day pressed. */
  onPick?: (d: Date) => void;
  /** Called with the day under the pointer or the keyboard (DateRangePicker's preview). */
  onHover?: (d: Date | null) => void;
  /** How each day looks: selected, inside a range, disabled. */
  dayState?: (d: Date) => DayState | undefined;
}

/** A month grid: selected days are rounded squares, today has a dot under the number. */
export function Calendar({ month: monthProp, defaultMonth, onMonthChange, focus: focusProp, onPick, onHover, dayState }: CalendarProps) {
  devWarn(focusProp !== undefined, 'Calendar', 'focus is deprecated: pass month={…} (the calendar follows it) or defaultMonth={…}.');
  const focus = monthProp !== undefined ? monthProp : focusProp !== undefined ? focusProp : defaultMonth;
  // Days are calendar days in the time zone (setTimeZone): read with zoned(), made with dayOf().
  const first = (d: Date) => {
    const z = zoned(d);
    return dayOf(z.y, z.m, 1);
  };
  const [month, setOwnMonth] = React.useState(() => first(focus || todayOf()));
  // A new month prop (another value picked outside, a reset): move there, during render so there is no flash.
  const followKey = monthProp ? zoned(monthProp).y * 12 + zoned(monthProp).m : null;
  const [followed, setFollowed] = React.useState(followKey);
  // The day the keyboard is on: the only day in the Tab order (the focused, else the selected, else today, else the
  // 1st), always in the month shown.
  const [active, setActive] = React.useState<Date>(() => focus || todayOf());
  // The keyboard's day follows too: the new value, or today once the value is cleared (null).
  if (followKey !== followed) {
    setFollowed(followKey);
    const to = monthProp ?? (monthProp === null ? todayOf() : null);
    if (to) {
      setOwnMonth(first(to));
      setActive(to);
    }
  }
  const setMonth = (d: Date) => {
    setOwnMonth(d);
    onMonthChange?.(d);
  };
  const today = todayOf();
  const { y, m } = zoned(month);
  const act = zoned(active);
  const cur = act.y === y && act.m === m ? active : dayOf(y, m, Math.min(act.d, daysInMonth(y, m)));
  const grid = React.useRef<HTMLDivElement>(null);
  const moveTo = React.useRef(false);
  React.useEffect(() => {
    if (!moveTo.current) return;
    moveTo.current = false;
    grid.current?.querySelector<HTMLButtonElement>('.ui-cal-day[tabindex="0"]')?.focus();
  });
  const go = (d: Date) => {
    // Disabled days are passed over in the same direction, up to a month.
    const step = d < cur ? -1 : 1;
    for (let k = 0; k < 31 && dayState?.(d)?.disabled; k++) d = dayAdd(d, step);
    setActive(d);
    const z = zoned(d);
    if (z.m !== m || z.y !== y) setMonth(dayOf(z.y, z.m, 1));
    moveTo.current = true;
    onHover?.(d);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (browserKey(e)) return;
    const c = zoned(cur);
    const wd = (c.wd - format.firstDay() + 7) % 7;
    const sameDayIn = (dm: number) => {
      const to = new Date(Date.UTC(c.y, c.m + dm, 1));
      return dayOf(to.getUTCFullYear(), to.getUTCMonth(), Math.min(c.d, daysInMonth(to.getUTCFullYear(), to.getUTCMonth())));
    };
    const to: Record<string, () => Date> = {
      ArrowLeft: () => dayAdd(cur, -1),
      ArrowRight: () => dayAdd(cur, 1),
      ArrowUp: () => dayAdd(cur, -7),
      ArrowDown: () => dayAdd(cur, 7),
      Home: () => dayAdd(cur, -wd),
      End: () => dayAdd(cur, 6 - wd),
      PageUp: () => sameDayIn(-1),
      PageDown: () => sameDayIn(1),
    };
    if (!to[e.key]) return;
    e.preventDefault();
    go(to[e.key]());
  };
  const start = (firstWeekday(y, m) - format.firstDay() + 7) % 7;
  const days = daysInMonth(y, m);
  const cells: (Date | null)[] = [...Array<null>(start).fill(null), ...Array.from({ length: days }, (_, i) => dayOf(y, m, i + 1))];
  return (
    <div className="ui-cal">
      <div className="ui-cal-head">
        <button type="button" className="ui-cal-nav" aria-label={tr('上個月')} onClick={() => setMonth(dayOf(y, m - 1, 1))}>
          <Icon name="caret-left" size={16} />
        </button>
        <span className="ui-cal-title" aria-live="polite">
          {format.month(month)}
        </span>
        <button type="button" className="ui-cal-nav" aria-label={tr('下個月')} onClick={() => setMonth(dayOf(y, m + 1, 1))}>
          <Icon name="caret-right" size={16} />
        </button>
      </div>
      <div ref={grid} className="ui-cal-grid" role="group" aria-label={format.month(month)} onKeyDown={onKey}>
        {format.weekdays().map((w, i) => (
          <span key={'w' + i} className="ui-cal-wk" aria-hidden="true">
            {w}
          </span>
        ))}
        {cells.map((c, i) => {
          if (!c) return <span key={'e' + i} />;
          const st = dayState?.(c) ?? {};
          const isToday = sameDay(c, today);
          return (
            <button
              key={i}
              type="button"
              disabled={st.disabled}
              className={cx('ui-cal-day', st.selected && 'is-sel', st.inRange && 'is-range', st.start && 'is-start', st.end && 'is-end', isToday && 'is-today')}
              aria-pressed={!!st.selected}
              aria-label={format.date(c, { weekday: false, long: true }) + (isToday ? tr('（今天）') : '')}
              tabIndex={sameDay(c, cur) ? 0 : -1}
              onFocus={() => !sameDay(c, cur) && setActive(c)}
              onClick={() => onPick?.(c)}
              onMouseEnter={onHover ? () => onHover(c) : undefined}
            >
              {zoned(c).d}
            </button>
          );
        })}
      </div>
    </div>
  );
}

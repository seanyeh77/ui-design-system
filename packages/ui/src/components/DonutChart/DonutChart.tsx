import * as React from 'react';
import { ChartTable } from '../../internal/chart';
import { cx, useFontLoads } from '../../internal/util';
import { format } from '../../format';
import { tr } from '../../i18n';

export interface DonutDatum {
  /** The slice's name: the legend, the table and onChange. Unique. */
  label: string;
  /** Its amount, 0 or more. */
  value: number;
}

export interface DonutChartProps {
  /** The parts, largest first is easiest to read. Over seven, the first six stay and the rest become one 「其他」. */
  data: DonutDatum[];
  /** What the chart shows, for screen readers and the data table: 「本月支出」. */
  label: string;
  /** Above the total in the middle, e.g. 「本月支出」. Default: none (the total alone). */
  centerLabel?: string;
  /** Write amounts as money in this currency ('TWD'): NT$ 48,200. */
  currency?: string;
  /** After each amount when there is no currency: 「筆」「GB」. */
  unit?: string;
  /** Decimals of the amounts. Default 0. */
  decimals?: number;
  /** The selected slice's label (controlled); null for none. */
  value?: string | null;
  /** A slice was picked (a click on it or on its legend row, or Enter or Space on the row): its label and datum, e.g. to
   *  show its subcategories. Without it the chart only shows. */
  onChange?: (label: string, datum: DonutDatum) => void;
  /** Diameter of the ring in px. Default 180. */
  size?: number;
  /** Extra class on the root element. */
  className?: string;
}

// Slices in chart-1, 2, 3, 5, 6, 7; 「其他」 in chart-4, the neutral warm grey.
export const SLICE = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-5)', 'var(--chart-6)', 'var(--chart-7)'];
export const OTHER = 'var(--chart-4)';

/** Seven parts at most: the first six and 「其他」 (their sum) when there are more. */
export function donutParts(data: DonutDatum[]): (DonutDatum & { color: string; other: boolean })[] {
  const other = tr('其他');
  const kept = data.length > 7 ? data.slice(0, 6) : data;
  const rest = data.length > 7 ? data.slice(6).reduce((s, d) => s + Math.max(0, d.value), 0) : 0;
  let k = 0;
  const parts = kept.map((d) => {
    const isOther = d.label === other;
    return { ...d, value: Math.max(0, d.value), other: isOther, color: isOther ? OTHER : SLICE[k++ % SLICE.length] };
  });
  if (data.length > 7) parts.push({ label: other, value: rest, other: true, color: OTHER });
  return parts;
}

/** 「NT$ 124.6 萬」: the figure in Geist Mono, the Chinese unit (萬, 億) in the text font. */
function CjkUnit({ text }: { text: string }) {
  const m = /^(.*?)([\u2e80-\u9fff]+)$/.exec(text);
  if (!m) return <>{text}</>;
  return (
    <>
      {m[1]}
      <span className="ui-donut-unit">{m[2]}</span>
    </>
  );
}

/** A part of a whole as a ring: up to six slices and 「其他」, the total in the middle, and a legend with each amount
 *  and share. With onChange the slices and legend rows can be picked (to drill down). */
export function DonutChart({ data, label, centerLabel, currency, unit, decimals = 0, value, onChange, size = 180, className }: DonutChartProps) {
  const parts = donutParts(data);
  const total = parts.reduce((s, d) => s + d.value, 0);
  const amount = (v: number) => (currency ? format.money(v, { currency }) : format.number(v, decimals) + (unit ? ' ' + unit : ''));
  const share = (v: number) => (total > 0 ? format.percent((v / total) * 100, 1) : '—');
  const [hover, setHover] = React.useState<string | null>(null);
  const R = 50;
  // A 12-unit ring: the hole is 114 px across at the default size, room for 「NT$ 48,200」 in 16 px.
  const r = 38;
  const at = (ang: number, rad: number) => `${(60 + rad * Math.cos(ang)).toFixed(3)} ${(60 + rad * Math.sin(ang)).toFixed(3)}`;
  const fracs = parts.map((d) => (total > 0 ? d.value / total : 0));
  const slices = parts.map((d, i) => {
    const frac = fracs[i];
    // Each slice starts where the ones before it end, from 12 o'clock.
    const a0 = -Math.PI / 2 + fracs.slice(0, i).reduce((t, f) => t + f, 0) * Math.PI * 2;
    // A whole ring is two halves: an arc cannot start and end at the same point.
    const a1 = a0 + Math.min(frac, 0.99999) * Math.PI * 2;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const path = `M${at(a0, R)}A${R} ${R} 0 ${large} 1 ${at(a1, R)}L${at(a1, r)}A${r} ${r} 0 ${large} 0 ${at(a0, r)}Z`;
    return { d, path, frac };
  });
  const pick = (d: (typeof parts)[number]) => onChange?.(d.label, { label: d.label, value: d.value });
  const lit = hover ?? value ?? null;
  // The total fits the hole: 16 px when it can, down to 12 px, then the compact form (「NT$ 124.6 萬」); the full value
  // stays in the legend and the table. The hole is 76 of 120 across; its text row is about 84 % of that.
  const holeW = Math.floor(((size * 2 * r) / 120) * 0.84);
  const full = amount(total);
  const short = currency ? format.money(total, { currency, compact: true }) : format.compact(total) + (unit ? '\u00a0' + unit : '');
  const totalRef = React.useRef<HTMLSpanElement>(null);
  const fonts = useFontLoads();
  const [fit, setFit] = React.useState<{ key: string; px: number | null; compact: boolean }>({ key: '', px: null, compact: false });
  const key = `${full}|${size}`;
  const compact = fit.key === key && fit.compact;
  React.useLayoutEffect(() => {
    const el = totalRef.current;
    if (!el) return;
    el.style.fontSize = '';
    const base = parseFloat(getComputedStyle(el).fontSize) || 16;
    const need = el.scrollWidth;
    if (need <= holeW) return setFit((f) => (f.key === key && f.px === null && f.compact === compact ? f : { key, px: null, compact }));
    const px = Math.floor((base * holeW) / need);
    if (px < 12 && !compact) return setFit({ key, px: null, compact: true });
    setFit({ key, px: Math.max(px, 12), compact });
  }, [key, compact, holeW, fonts]);
  const totalPx = fit.key === key ? fit.px : null;
  return (
    <div className={cx('ui-donut', className)}>
      {/* The root is the size container; the ring and legend sit in the body, which the container query lays out. */}
      <div className="ui-donut-body">
        <div className="ui-donut-ring" style={{ width: size, height: size }}>
          <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true">
            {slices.map(({ d, path, frac }) =>
              frac > 0 ? (
                <path
                  key={d.label}
                  d={path}
                  fill={d.color}
                  className={cx('ui-donut-slice', onChange && 'is-pickable', lit && lit !== d.label && 'is-dim')}
                  onMouseEnter={() => setHover(d.label)}
                  onMouseLeave={() => setHover(null)}
                  onClick={onChange ? () => pick(d) : undefined}
                />
              ) : null,
            )}
          </svg>
          <div className="ui-donut-center" aria-hidden="true">
            {centerLabel ? <span className="ui-donut-center-label">{centerLabel}</span> : null}
            <span ref={totalRef} className="ui-donut-total" style={totalPx ? { fontSize: totalPx + 'px' } : undefined}>
              {compact ? <CjkUnit text={short} /> : full}
            </span>
          </div>
        </div>
        <ul className="ui-donut-legend" aria-label={label}>
          {parts.map((d) => {
            const inner = (
              <>
                <span className="ui-donut-swatch" style={{ background: d.color }} aria-hidden="true" />
                <span className="ui-donut-name">{d.label}</span>
                <span className="ui-donut-amount">{amount(d.value)}</span>
                <span className="ui-donut-share">{share(d.value)}</span>
              </>
            );
            return (
              <li key={d.label} onMouseEnter={() => setHover(d.label)} onMouseLeave={() => setHover(null)}>
                {onChange ? (
                  <button type="button" className="ui-donut-row" aria-pressed={value === d.label} onClick={() => pick(d)}>
                    {inner}
                  </button>
                ) : (
                  <span className="ui-donut-row">{inner}</span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      {/* The total in the middle is hidden from screen readers: it is the table's last row. */}
      <ChartTable
        caption={label}
        head={[tr('項目'), tr('數值'), tr('比例')]}
        rows={[...parts.map((d) => [d.label, amount(d.value), share(d.value)]), [tr('合計'), full, total > 0 ? format.percent(100, 1) : '—']]}
      />
    </div>
  );
}

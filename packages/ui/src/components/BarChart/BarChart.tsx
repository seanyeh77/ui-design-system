import * as React from 'react';
import { ChartTable, ChartTip, axisTicks, chartKey, chartNumber, seriesColor, ticksDecimals, useAxisWidth, type ChartFormat } from '../../internal/chart';
import { cx, digits } from '../../internal/util';
import { tr } from '../../i18n';
import { announce } from '../../announce';

export interface BarDatum {
  /** The category's name: the x label, the tooltip and the data table. */
  label: string;
  /** Shorter x-axis label when the full one would crowd. */
  short?: string;
  /** The bar's value, in unit. */
  value: number;
}

export interface BarSeries {
  /** The series' name: the legend, the tooltip and the data table, e.g. 「收入」. */
  name: string;
  /** One value per label, in order; may be negative. */
  values: number[];
  /** Its color, chart-1 to chart-7. Default: the series' place (chart-1, chart-2, …). */
  color?: 1 | 2 | 3 | 4 | 5 | 6 | 7;
}

export interface BarChartProps {
  /** One bar per item, in order (one series). For several series give labels and series instead. */
  data?: BarDatum[];
  /** With series: the categories along the x axis, e.g. months. */
  labels?: string[];
  /** Several series: side by side in each category (grouped), or one on another with stacked. Up to 7. */
  series?: BarSeries[];
  /** Stack the series in each category instead of placing them side by side: positives up, negatives down. */
  stacked?: boolean;
  /** A line over the bars, one value per label (may be negative), e.g. 「結餘」. */
  line?: { name: string; values: number[] };
  /** One series colored by sign instead of chart-1: 'market' in the market colors (red up, green down by default),
   *  'money' in the income and expense colors. */
  signColors?: 'market' | 'money';
  /** Describes the chart for screen readers. */
  label: string;
  /** After each value, and above the y axis, e.g. 「次」. */
  unit?: string;
  /** Decimals of the values in the tooltip. Default 0. */
  decimals?: number;
  /** 'compact': the axis and the tooltip write 128 萬 and 1.5 億 (12.8M in English) instead of 1,280,000. Default
   *  'number'. */
  format?: ChartFormat;
  /** Top of the y axis. Default: the first round tick at or above the largest value. */
  max?: number;
  /** Height of the bars' area in px, or 'fill' to fill the parent's height (a Card in a Grid row as tall as its
   *  neighbours), at least 160 px. Default 200. */
  height?: number | 'fill';
  /** Extra class on the root element. */
  className?: string;
}

const SIGN = { market: ['var(--market-up)', 'var(--market-down)'], money: ['var(--income)', 'var(--expense)'] } as const;

/** The y axis for values that may be negative: ticks from a round bottom (0 when nothing is negative) to a round top. */
export function barAxis(values: number[], top?: number, dec?: number): number[] {
  const hi = Math.max(0, ...values);
  const lo = Math.min(0, ...values);
  if (lo >= 0) return axisTicks(0, Math.max(1, hi), { top, dec });
  // Negative values: the same steps on both sides of 0, as many as each side needs.
  const up = axisTicks(0, Math.max(hi, -lo, 1), { dec });
  const step = up[1] - up[0];
  const below = Math.ceil(-lo / step - 1e-9);
  const above = Math.max(1, Math.ceil(hi / step - 1e-9));
  return Array.from({ length: below + above + 1 }, (_, i) => +((i - below) * step).toPrecision(12));
}

/** Compares a few categories: rounded bars that grow in, a tooltip on hover. Several series side by side or stacked,
 *  negative values below the axis, and a line over the bars. */
export function BarChart({
  data,
  labels: labelsProp,
  series: seriesProp,
  stacked = false,
  line,
  signColors,
  label,
  unit,
  decimals,
  format: fmt,
  max,
  height = 200,
  className,
}: BarChartProps) {
  const [hi, setHi] = React.useState(-1);
  const root = React.useRef<HTMLDivElement>(null);
  const series: BarSeries[] = seriesProp ?? [{ name: label, values: (data ?? []).map((d) => d.value) }];
  const labels = labelsProp ?? (data ?? []).map((d) => d.label);
  const shorts = labelsProp ?? (data ?? []).map((d) => d.short || d.label);
  const n = labels.length;
  const sum = (i: number, pos: boolean) => series.reduce((s, x) => s + (pos ? Math.max(0, x.values[i] ?? 0) : Math.min(0, x.values[i] ?? 0)), 0);
  const extent = [
    ...(stacked ? labels.flatMap((_, i) => [sum(i, true), sum(i, false)]) : series.flatMap((s) => s.values)),
    ...(line ? line.values : []),
  ].filter((v) => Number.isFinite(v));
  const ticks = barAxis(extent, max, decimals);
  const lo = ticks[0];
  const top = ticks[ticks.length - 1];
  const y = (v: number) => ((v - lo) / (top - lo)) * 100;
  const zero = y(0);
  const tickDec = fmt === 'compact' ? undefined : ticksDecimals(ticks);
  const tickText = ticks.map((t) => chartNumber(t, fmt, tickDec));
  // The y labels' own width: a 7-figure value or 「150 萬」 is never drawn outside the card.
  const axisW = useAxisWidth(root, tickText) + 8;
  const suffix = unit ? ' ' + unit : '';
  const val = (v: number) => chartNumber(v, fmt, decimals) + suffix;
  const colorOf = (s: BarSeries, k: number, v: number) =>
    signColors && series.length === 1 ? SIGN[signColors][v < 0 ? 1 : 0] : s.color ? `var(--chart-${s.color})` : seriesColor(k);
  const many = series.length > 1;
  const legend = many || line;
  const rowsAt = (i: number) => [
    ...series.map((s, k) => ({ name: s.name, value: val(s.values[i] ?? 0), color: many ? colorOf(s, k, s.values[i] ?? 0) : undefined })),
    ...(line ? [{ name: line.name, value: val(line.values[i] ?? 0), color: 'var(--ink)' }] : []),
  ];
  const show = (i: number) => {
    setHi(i);
    announce(
      labels[i] +
        tr('：') +
        rowsAt(i)
          .map((r) => (many || line ? r.name + ' ' : '') + r.value)
          .join(tr('，')),
    );
  };
  const fill = height === 'fill';
  // Bars in one category: side by side (grouped) or one on another from 0 (stacked).
  const barsAt = (i: number) => {
    if (stacked) {
      let up = 0;
      let down = 0;
      const bars = series.map((s, k) => {
        const v = s.values[i] ?? 0;
        const from = v >= 0 ? up : down;
        const to = from + v;
        if (v >= 0) up = to;
        else down = to;
        const [a, b] = [Math.min(from, to), Math.max(from, to)];
        return { k, v, left: 0, width: 100, bottom: y(a), height: y(b) - y(a), color: colorOf(s, k, v), end: false };
      });
      // Only the outermost segment on each side of 0 gets the rounded end.
      const lastUp = bars.map((b) => b.v > 0).lastIndexOf(true);
      const lastDown = bars.map((b) => b.v < 0).lastIndexOf(true);
      return bars.map((b, k) => ({ ...b, end: k === lastUp || k === lastDown }));
    }
    const w = 100 / series.length;
    return series.map((s, k) => {
      const v = s.values[i] ?? 0;
      return { k, v, left: k * w, width: w, bottom: v >= 0 ? zero : y(v), height: Math.abs(y(v) - zero), color: colorOf(s, k, v), end: true };
    });
  };
  return (
    <div
      ref={root}
      className={cx('ui-chart', fill && 'is-fill', className)}
      style={{ '--axis-w': axisW + 'px', ...(fill ? {} : { '--bars-h': height + 'px' }) } as React.CSSProperties}
    >
      {legend ? (
        <div className="ui-chart-legend" aria-hidden="true">
          {many
            ? series.map((s, k) => (
                <span key={k}>
                  <span className="ui-chart-swatch" style={{ background: colorOf(s, k, 1) }} />
                  {s.name}
                </span>
              ))
            : null}
          {line ? (
            <span>
              <span className="ui-chart-swatch is-line" />
              {line.name}
            </span>
          ) : null}
        </div>
      ) : null}
      {unit ? (
        <div className="ui-chart-axisunit" aria-hidden="true">
          {unit}
        </div>
      ) : null}
      <div
        className="ui-bars"
        // Keys move between bars inside it: an application, so screen readers pass the arrows on. The values are also
        // in the data table after it.
        role="application"
        aria-label={label}
        aria-roledescription={tr('長條圖')}
        aria-description={tr('左右方向鍵查看每一項的數值')}
        tabIndex={n ? 0 : undefined}
        onMouseLeave={() => setHi(-1)}
        // The keyboard sees the values too: ← → move between bars, each read aloud as it shows.
        onFocus={() => hi < 0 && n && show(0)}
        onBlur={() => setHi(-1)}
        onKeyDown={(e) => {
          const to = chartKey(e, hi, n);
          if (to != null) show(to);
        }}
      >
        {ticks.map((t, i) => (
          <div key={'g' + i} className={cx('ui-bars-grid', t === 0 && 'is-axis')} style={{ bottom: y(t) + '%' }}>
            <span className="ui-chart-tick">{tickText[i]}</span>
          </div>
        ))}
        <div className={cx('ui-bars-row', many && !stacked && 'is-grouped')}>
          {labels.map((_, i) => (
            <div key={i} className="ui-bar-slot" onMouseEnter={() => setHi(i)}>
              {barsAt(i).map((b) =>
                b.height > 0 ? (
                  <div
                    key={b.k}
                    className={cx('ui-bar', b.v < 0 && 'is-neg', !b.end && 'is-mid')}
                    style={{
                      left: b.left + '%',
                      // Grouped bars 2 px apart.
                      width: many && !stacked ? `calc(${b.width}% - 2px)` : b.width + '%',
                      bottom: b.bottom + '%',
                      height: b.height + '%',
                      background: b.color,
                      animationDelay: i * 40 + 'ms',
                      opacity: hi >= 0 && hi !== i ? 0.55 : 1,
                    }}
                  />
                ) : null,
              )}
              {hi === i ? (
                <ChartTip
                  title={many || line ? labels[i] : undefined}
                  style={{
                    bottom: `calc(${Math.min(100, Math.max(zero, ...barsAt(i).map((b) => b.bottom + b.height)))}% + 8px)`,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    whiteSpace: 'nowrap',
                  }}
                  rows={many || line ? rowsAt(i) : [{ name: labels[i], value: val(series[0].values[i] ?? 0) }]}
                />
              ) : null}
            </div>
          ))}
        </div>
        {line && n ? (
          <>
            <svg className="ui-bars-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <polyline points={line.values.map((v, i) => `${((i + 0.5) / n) * 100},${100 - y(v)}`).join(' ')} vectorEffect="non-scaling-stroke" />
            </svg>
            {line.values.map((v, i) => (
              <span
                key={i}
                className={cx('ui-bars-dot', hi === i && 'is-on')}
                style={{ left: ((i + 0.5) / n) * 100 + '%', bottom: y(v) + '%' }}
                aria-hidden="true"
              />
            ))}
          </>
        ) : null}
      </div>
      <div className="ui-bars-labels" aria-hidden="true">
        {shorts.map((s, i) => (
          <span key={i}>{digits(s)}</span>
        ))}
      </div>
      <ChartTable
        caption={label}
        head={[
          tr('項目'),
          ...(many || line
            ? [...series.map((s) => s.name), ...(line ? [line.name] : [])].map((s) => (unit ? `${s}（${unit}）` : s))
            : [unit ? tr('數值（{unit}）', { unit }) : tr('數值')]),
        ]}
        rows={labels.map((l, i) => [
          l,
          ...series.map((s) => chartNumber(s.values[i] ?? 0, fmt, decimals)),
          ...(line ? [chartNumber(line.values[i] ?? 0, fmt, decimals)] : []),
        ])}
      />
    </div>
  );
}

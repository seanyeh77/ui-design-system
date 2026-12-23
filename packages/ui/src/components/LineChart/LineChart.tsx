import * as React from 'react';
import {
  ChartTable,
  ChartTip,
  LegendToggle,
  axisTicks,
  chartKey,
  chartNumber,
  seriesColor,
  smoothPath,
  ticksDecimals,
  toggled,
  useAxisWidth,
  type ChartFormat,
  type Point,
} from '../../internal/chart';
import { cx, digits, useWidth } from '../../internal/util';
import { format } from '../../format';
import { tr } from '../../i18n';
import { announce } from '../../announce';
import { StatusBand, StatusLegend, type StatusBandProps } from '../StatusBand/StatusBand';

export interface LineSeries {
  /** The series' name: the legend, the tooltip and the data table. */
  name: string;
  /** One value per label; null where there is none (a forecast ahead of the measurements, a gap). */
  values: (number | null)[];
  /** A dashed line, e.g. a forecast or a baseline; the legend shows it dashed too. */
  dashed?: boolean;
  /** Which chart color (chart-1 to chart-7) instead of the series' place, e.g. 3 for a forecast, 4 for a baseline.
   *  'market': a price over the period, in market-up when it ended higher than it began and market-down when lower
   *  (red up, green down by default). */
  color?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 'market';
}

export interface LineBand {
  /** The two series (indexes in series) the band fills between, e.g. [0, 1] for actual and forecast. */
  between: [number, number];
  /** `diverge`: orange where the first is above the second, blue where below (diverge-pos / diverge-neg, 30%).
   *  `success`: success at 28%, for what was saved between actual use and a baseline. */
  tone: 'diverge' | 'success';
  /** Its entry in the legend, e.g. 「實際偏高或偏低」 or 「省下的電」. */
  label: string;
}

export interface LineThreshold {
  /** The level, in the chart's unit. */
  value: number;
  /** Written on the line at the right, e.g. 「上限 29 °C」. */
  label: string;
  /** `warning` for a level to watch, `danger` for a limit. */
  tone: 'warning' | 'danger';
}

export interface LineChartProps {
  /** Up to 4 series (chart-1 to chart-4); a legend with each name appears for 2 or more. */
  series: LineSeries[];
  /** One label per point on the x axis. */
  labels: string[];
  /** Describes the chart for screen readers. */
  label: string;
  /** After each value in the tooltip, and above the y axis, e.g. 「°C」. */
  unit?: string;
  /** Decimals of the values in the tooltip. Default 0. */
  decimals?: number;
  /** 'compact': the axis writes 40 萬 and 1.5 億 (400K in English) instead of 400,000; the tooltip, the spoken value and
   *  the data table keep the full figure. Default 'number'. */
  format?: ChartFormat;
  /** Values are money in this currency ('TWD'): the tooltip, the spoken value and the data table write NT$ 191,400. */
  currency?: string;
  /** Called with the point's label when it is clicked or Enter is pressed on it (e.g. to list that month's
   *  transactions); series: the line nearest the click, or the only line shown (undefined for Enter with several). */
  onSelect?: (label: string, series?: string) => void;
  /** Top of the y axis. Default: the first round tick at or above the largest value. */
  max?: number;
  /** Bottom of the y axis. Default 0; set it for values far from 0, such as temperatures. */
  min?: number;
  /** Show every nth x label when they would crowd. */
  labelEvery?: number;
  /** Fills between two series: the one exception to lines without fills (actual and forecast, use and baseline). */
  band?: LineBand;
  /** The point that is now: a 「現在」 line, and the part after it striped as forecast. */
  now?: number;
  /** Horizontal dashed lines for levels, e.g. a warning level and a limit. */
  thresholds?: LineThreshold[];
  /** One forecast point ahead, e.g. the next round: a hollow circle with its label. Its color is the series'. */
  marker?: { at: number; value: number; label: string; series?: number };
  /** A playhead at this point, for replaying: an accent line with a round handle on the x axis. Dragging (mouse,
   *  touch) or ← → Home End on the chart move it. */
  playhead?: number;
  /** The playhead moved (drag, ← → Home End): the new point's index. */
  onPlayheadChange?: (at: number) => void;
  /** A large figure above the chart, e.g. 「省 186 kWh（約 12%）」. */
  headline?: React.ReactNode;
  /** Shown in place of the lines when no series has a value. Default 「這段時間沒有資料」. */
  empty?: string;
  /** Height of the plot in px, axes included (x labels, the status band and the legend come on top). Default 240.
   *  Text in the chart stays at its own size however wide the chart is. */
  height?: number;
  /** A status band under the x axis, aligned with the points (StatusBand without its own spacing). */
  status?: Omit<StatusBandProps, 'count' | 'times' | 'legend' | 'className'>;
  /** Extra class on the root element. */
  className?: string;
}

/** Plot geometry in px: the 現在 label above T, the playhead handle below B. The y labels' width is measured. */
const T = 10;
const BELOW = 30;

/** Runs of consecutive points that have values. */
function runs(values: (number | null)[], X: (i: number) => number, Y: (v: number) => number): Point[][] {
  const out: Point[][] = [];
  let cur: Point[] = [];
  values.forEach((v, i) => {
    if (v == null || Number.isNaN(v)) {
      if (cur.length) out.push(cur);
      cur = [];
    } else cur.push([X(i), Y(v)]);
  });
  if (cur.length) out.push(cur);
  return out;
}

/** A trend over time: smooth lines, 5 grid lines, a guide and tooltip on hover. For monitoring it can also compare a
 *  forecast with what happened (band, now, thresholds, marker) and replay with a playhead. */
/** A market series: up when its last value is at or above its first. */
function marketColor(values: (number | null)[]): string {
  const vs = values.filter((v): v is number => v != null);
  return vs.length > 1 && vs[vs.length - 1] < vs[0] ? 'var(--market-down)' : 'var(--market-up)';
}
const colorOf = (s: LineSeries | undefined, i: number) =>
  s?.color === 'market' ? marketColor(s.values) : s?.color ? seriesColor(s.color - 1) : seriesColor(i);

export function LineChart({
  series,
  labels,
  label,
  unit,
  decimals,
  format: fmt,
  currency,
  onSelect,
  max,
  min = 0,
  labelEvery = 1,
  band,
  now,
  thresholds,
  marker,
  playhead,
  onPlayheadChange,
  headline,
  status,
  empty,
  height = 240,
  className,
}: LineChartProps) {
  const [hi, setHi] = React.useState(-1);
  // Series hidden from the legend (by index); at least one stays shown.
  const [off, setOff] = React.useState<ReadonlySet<number>>(() => new Set());
  const on = (i: number) => !off.has(i);
  const plot = React.useRef<HTMLDivElement>(null);
  // 640 px until measured, and where there is no layout (jsdom, the server).
  const W = useWidth(plot) || 640;
  const all = series.flatMap((s, i) => (on(i) ? s.values.filter((v): v is number => v != null) : []));
  const ticks = axisTicks(min, Math.max(min + 1, ...all, ...(thresholds ?? []).map((t) => t.value)), { top: max, dec: decimals });
  const top = ticks[ticks.length - 1];
  const tickDec = fmt === 'compact' ? undefined : ticksDecimals(ticks);
  const tickText = ticks.map((v) => chartNumber(v, fmt, tickDec));
  // The y labels' own width (measured): 「400,000」 or 「40 萬」 never touches the card's edge.
  const L = useAxisWidth(plot, tickText, W) + 8;
  const R = W - 10;
  const B = height - BELOW;
  const stripes = 'ui-stripes-' + React.useId().replace(/:/g, '');
  const dragging = React.useRef(false);
  const n = labels.length || series[0]?.values.length || 0;
  const step = (R - L) / Math.max(1, n - 1);
  const X = (i: number) => L + i * step;
  const Y = (v: number) => B - ((v - min) / (top - min)) * (B - T);
  const suffix = unit ? ' ' + unit : '';
  // The full figure: the axis may write 萬, the tooltip, the spoken value and the table never do.
  const full = (v: number) => (currency ? format.money(v, { currency }) : format.number(v, decimals ?? 0));
  const num = (v: number | null | undefined) => (v == null ? '-' : full(v) + (currency ? '' : suffix));
  const replay = playhead != null && !!onPlayheadChange;
  // 「13:30：實際 25.5 °C，預測 26 °C」: the point's time and every series' value there.
  const pointText = (j: number) =>
    (labels[j] ?? '') +
    tr('：') +
    series
      .filter((s, i) => on(i) && s.values[j] != null)
      .map((s) => (series.length > 1 ? s.name + ' ' : '') + num(s.values[j]))
      .join(tr('，'));
  const show = (j: number, say = true) => {
    setHi(j);
    if (say) announce(pointText(j));
  };
  // A slider says its own value (aria-valuetext) when it changes: no live-region message on top of it.
  const move = (j: number) => {
    if (replay) onPlayheadChange(j);
    show(j, !replay);
  };
  const at = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    return Math.max(0, Math.min(n - 1, Math.round((x - L) / step)));
  };
  // Each point's hover column is centred on it, a step wide. With few points half a step is wider than the room beside
  // the first and the last one: their columns are cut at the chart's edges (cutL, cutR px), so the page never widens.
  const hitL = Math.max(0, L - step / 2);
  const hitR = Math.min(W, R + step / 2);
  const cutL = hitL - (L - step / 2);
  const cutR = R + step / 2 - hitR;
  const edge = { left: (hitL / W) * 100 + '%', right: ((W - hitR) / W) * 100 + '%' };
  const colStyle = (j: number) => {
    const from = j === 0 ? hitL : X(j) - step / 2;
    const to = j === n - 1 ? hitR : X(j) + step / 2;
    return { flexGrow: to - from, '--at': ((X(j) - from) / (to - from)) * 100 + '%' } as React.CSSProperties;
  };
  // The readout beside its point: on the left of the points further right, and never past the chart's edges.
  const tipShift = (x: number) => `translateX(clamp(${-x}px, ${x > L + (R - L) * 0.65 ? '-100% - 12px' : '12px'}, calc(${W - x}px - 100%)))`;
  // An x label centred under its point, moved inside when it would run past the chart's left or right edge.
  const xLabelShift = (x: number) => `translateX(clamp(${-x}px, -50%, calc(${W - x}px - 100%)))`;
  const legend = series.length > 1 || band;
  // Fewer x labels when they would touch: Geist Mono 12 px is about 7.5 px a character, 12 px between labels.
  const widest = Math.max(0, ...labels.map((lb) => lb.length)) * 7.5 + 12;
  const every = Math.max(labelEvery, Math.ceil((n * widest) / Math.max(1, R - L) / labelEvery) * labelEvery);
  // The marker's label goes left of the point when it would run past the right edge (CJK about 14 px a character).
  const markerLeft = marker ? X(marker.at) + 10 + [...marker.label].reduce((w, c) => w + (c.charCodeAt(0) > 0x2e80 ? 14 : 8), 0) > W : false;
  // Band: one quadrilateral per step where both series have values, colored by which one is higher.
  const bandShapes: { d: string; up: boolean }[] = [];
  if (band && on(band.between[0]) && on(band.between[1])) {
    const a = series[band.between[0]]?.values ?? [];
    const b = series[band.between[1]]?.values ?? [];
    for (let i = 0; i < n - 1; i++) {
      const a0 = a[i],
        a1 = a[i + 1],
        b0 = b[i],
        b1 = b[i + 1];
      if (a0 == null || a1 == null || b0 == null || b1 == null) continue;
      bandShapes.push({
        d: `M${X(i)},${Y(a0)} L${X(i + 1)},${Y(a1)} L${X(i + 1)},${Y(b1)} L${X(i)},${Y(b0)} Z`,
        up: a0 + a1 >= b0 + b1,
      });
    }
  }
  const tipRows = (j: number) => {
    const rows = series
      .map((s, i) => ({ color: colorOf(series[i], i), name: s.name, value: on(i) ? s.values[j] : null }))
      .filter((r) => r.value != null)
      .map((r) => ({ ...r, value: num(r.value) }));
    if (band && on(band.between[0]) && on(band.between[1])) {
      const a = series[band.between[0]]?.values[j];
      const b = series[band.between[1]]?.values[j];
      if (a != null && b != null) rows.push({ color: '', name: tr('差'), value: (a - b > 0 ? '+' : '') + num(a - b) });
    }
    return rows;
  };
  const shown = hi >= 0 ? hi : -1;
  return (
    <div className={cx('ui-chart', className)}>
      {headline ? <div className="ui-chart-headline">{headline}</div> : null}
      {legend ? (
        <div className="ui-chart-legend">
          {series.map((s, i) =>
            series.length > 1 ? (
              <LegendToggle
                key={i}
                name={s.name}
                color={colorOf(series[i], i)}
                dashed={s.dashed}
                shown={on(i)}
                last={on(i) && series.filter((_, k) => on(k)).length === 1}
                onToggle={() => setOff(toggled(off, i))}
              />
            ) : (
              <span key={i}>
                <span
                  className={cx('ui-chart-swatch', s.dashed && 'is-dashed')}
                  style={{ background: s.dashed ? undefined : colorOf(series[i], i), color: colorOf(series[i], i) }}
                />
                {s.name}
              </span>
            ),
          )}
          {band ? (
            <span aria-hidden="true">
              <span className={cx('ui-chart-swatch', 'is-band', 'is-' + band.tone)} />
              {band.label}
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
        ref={plot}
        className={cx('ui-chart-plot', replay && 'is-replay')}
        tabIndex={n ? 0 : undefined}
        // Replay: a slider over the points (its value read as 「時間：數值」). Reading points: an application, so screen
        // readers pass the arrow keys on; the values are also in the data table after the chart.
        {...(replay
          ? {
              role: 'slider',
              'aria-valuemin': 0,
              'aria-valuemax': Math.max(0, n - 1),
              'aria-valuenow': playhead,
              'aria-valuetext': pointText(playhead),
              'aria-orientation': 'horizontal' as const,
            }
          : { role: 'application', 'aria-roledescription': tr('折線圖') })}
        aria-label={label}
        aria-description={
          replay ? tr('左右方向鍵移動播放頭') : onSelect ? tr('左右方向鍵查看每一個時間點的數值，Enter 開啟') : tr('左右方向鍵查看每一個時間點的數值')
        }
        onMouseLeave={() => !dragging.current && setHi(-1)}
        // The keyboard sees the values too: ← → move between points, each read aloud as it shows.
        onFocus={() => hi < 0 && n && show(replay ? playhead : 0, !replay)}
        onBlur={() => setHi(-1)}
        onKeyDown={(e) => {
          const at = replay ? playhead : hi;
          if (onSelect && at >= 0 && e.key === 'Enter') {
            e.preventDefault();
            const shownNames = series.filter((_, i) => on(i)).map((s) => s.name);
            return onSelect(labels[at] ?? '', shownNames.length === 1 ? shownNames[0] : undefined);
          }
          const to = chartKey(e, replay ? playhead : hi, n);
          if (to != null) move(to);
        }}
        onPointerDown={
          replay
            ? (e) => {
                if (e.button !== 0) return;
                dragging.current = true;
                try {
                  // eslint-disable-next-line no-restricted-syntax -- scrubs the chart, not a divider
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                } catch {
                  /* a pointer the browser no longer tracks: dragging still works inside the chart */
                }
                move(at(e));
              }
            : undefined
        }
        onPointerMove={
          replay
            ? (e) => {
                if (dragging.current) move(at(e));
              }
            : undefined
        }
        onPointerUp={() => {
          dragging.current = false;
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
      >
        {/* The group around it carries the name and the keys. */}
        <svg viewBox={`0 0 ${W} ${height}`} width="100%" height={height} aria-hidden="true">
          {now != null && now < n - 1 ? (
            <>
              {/* After now everything is forecast: the same 45° stripes as ui-forecast (4 px line, 9 px period). */}
              <defs>
                <pattern id={stripes} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <rect width="4" height="9" className="ui-chart-stripe" />
                </pattern>
              </defs>
              <rect x={X(now)} y={T} width={R - X(now)} height={B - T} fill={`url(#${stripes})`} />
            </>
          ) : null}
          {ticks.map((v, i) => (
            <g key={i}>
              <line x1={L} x2={R} y1={Y(v)} y2={Y(v)} className={i ? 'ui-chart-grid' : 'ui-chart-axis'} />
              <text x={L - 8} y={Y(v) + 4} textAnchor="end" className="ui-chart-tick">
                {tickText[i]}
              </text>
            </g>
          ))}
          {bandShapes.map((s, i) => (
            <path key={i} d={s.d} className={cx('ui-chart-band', band?.tone === 'success' ? 'is-success' : s.up ? 'is-pos' : 'is-neg')} />
          ))}
          {(thresholds ?? []).map((t, i) => (
            <g key={i} className={'ui-chart-threshold is-' + t.tone}>
              <line x1={L} x2={R} y1={Y(t.value)} y2={Y(t.value)} />
              <text x={R - 2} y={Y(t.value) - 5} textAnchor="end">
                {t.label}
              </text>
            </g>
          ))}
          {series.map((s, i) =>
            (on(i) ? runs(s.values, X, Y) : []).map((pts, k) => (
              <path
                key={i + '-' + k}
                d={smoothPath(pts)}
                pathLength={s.dashed ? undefined : 1}
                className={cx('ui-chart-line', s.dashed && 'is-dashed')}
                style={{ stroke: colorOf(series[i], i), animationDelay: i * 150 + 'ms' }}
              />
            )),
          )}
          {now != null ? (
            <g className="ui-chart-now">
              <line x1={X(now)} x2={X(now)} y1={T - 4} y2={B} />
              <text x={X(now)} y={T - 8} textAnchor="middle">
                {tr('現在')}
              </text>
            </g>
          ) : null}
          {marker ? (
            <g className="ui-chart-marker">
              <circle
                cx={X(marker.at)}
                cy={Y(marker.value)}
                r={5.5}
                style={{ stroke: colorOf(series[marker.series ?? series.length - 1], marker.series ?? series.length - 1) }}
              />
              <text x={X(marker.at) + (markerLeft ? -10 : 10)} y={Y(marker.value) + 20} textAnchor={markerLeft ? 'end' : 'start'}>
                {marker.label}
              </text>
            </g>
          ) : null}
          {replay ? (
            <g className="ui-chart-playhead">
              <line x1={X(playhead)} x2={X(playhead)} y1={T} y2={B} />
              <circle cx={X(playhead)} cy={B} r={8} />
            </g>
          ) : null}
        </svg>
        <div className={cx('ui-chart-hit', onSelect && 'is-selectable')} style={{ ...edge, bottom: BELOW }}>
          {labels.map((_, j) => (
            <div
              key={j}
              onMouseEnter={() => !dragging.current && setHi(j)}
              className="ui-chart-col"
              style={colStyle(j)}
              onClick={
                onSelect
                  ? (e) => {
                      // The shown line nearest the click at this point.
                      const r = e.currentTarget.getBoundingClientRect();
                      const yPx = r.height > 0 ? ((e.clientY - r.top) / r.height) * B : 0;
                      let best: string | undefined;
                      let dist = Infinity;
                      series.forEach((s, i) => {
                        const v = s.values[j];
                        if (!on(i) || v == null) return;
                        const d = Math.abs(Y(v) - yPx);
                        if (d < dist) [best, dist] = [s.name, d];
                      });
                      onSelect(labels[j] ?? '', best);
                    }
                  : undefined
              }
            >
              {shown === j ? (
                <>
                  <div className="ui-chart-guide" />
                  {series.map((s, i) => {
                    const v = s.values[j];
                    return v == null || !on(i) ? null : (
                      <span key={i} className="ui-chart-dot" style={{ top: (Y(v) / B) * 100 + '%', background: colorOf(series[i], i) }} />
                    );
                  })}
                </>
              ) : null}
            </div>
          ))}
        </div>
        {!all.length ? <div className="ui-chart-empty">{empty ?? tr('這段時間沒有資料')}</div> : null}
        {shown >= 0 ? (
          <ChartTip title={labels[shown]} style={{ left: (X(shown) / W) * 100 + '%', transform: tipShift(X(shown)) }} rows={tipRows(shown)} />
        ) : null}
      </div>
      {status ? (
        <div style={{ marginLeft: edge.left, marginRight: edge.right, overflow: 'clip' }}>
          <div style={{ marginLeft: -cutL, marginRight: -cutR }}>
            <StatusBand {...status} count={n} times={labels} legend={false} className="is-attached" />
          </div>
        </div>
      ) : null}
      <div className="ui-chart-xlabels is-placed" aria-hidden="true">
        {labels.map((lb, j) =>
          every > 1 && j % every ? null : (
            <span key={j} style={{ left: (X(j) / W) * 100 + '%', transform: xLabelShift(X(j)) }}>
              {digits(lb)}
            </span>
          ),
        )}
      </div>
      {status ? <StatusLegend classes={status.classes} label={status.label} /> : null}
      <ChartTable
        caption={label}
        head={[tr('時間點'), ...series.map((s) => (unit ? tr('{name}（{unit}）', { name: s.name, unit }) : s.name))]}
        rows={labels.map((lb, j) => [lb, ...series.map((s) => (s.values[j] == null ? '-' : full(s.values[j] as number)))])}
      />
    </div>
  );
}

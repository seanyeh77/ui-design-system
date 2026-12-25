import * as React from 'react';
import { format, MINUS } from '../../format';
import { devWarn } from '../../internal/dev';
import { I18N, tr } from '../../i18n';
import { kpiText, smoothPath, useCountUp, useFitText, useWiderThanHalf, type Point } from '../../internal/chart';
import { cx, digits, useCut } from '../../internal/util';
import { codeText } from '../InlineCode/InlineCode';
import { Tooltip } from '../Tooltip/Tooltip';
import { Icon } from '../../icons/Icon';
import { includeIcons } from '../../icons/store';
import phCaretRight from '../../icons/ph/caret-right';
import { TrendIcon } from '../../internal/glyphs';

includeIcons(phCaretRight);

export interface KpiCardProps {
  /** What is measured: 「本月營收」. */
  label: string;
  /** The figure, as a number (counts up from 0 when it first appears; a later value is shown at once). No value (null,
   *  undefined, NaN): a muted 「-」, read as 「無資料」, without unit and change. Never pass 0 for a missing reading. */
  value: number | null | undefined;
  /** 'money' shows NT$ 1,280; 'percent' 1 decimal without the % sign: pass unit="%" (same as DataTable). Default 'number'. */
  format?: 'number' | 'money' | 'percent';
  /** The figure is itself a gain or a loss: write its + or − and color it, as Change does and as a DataTable column's
   *  `sign`. 'market': a price move or an unrealized gain, in the market colors with an arrow, read 「上漲」「下跌」; its
   *  delta is written the same way (+5.9%). 'money': an amount in or out, in the income or expense color. */
  sign?: 'market' | 'money';
  /** For money. Default: the locale's currency (TWD). */
  currency?: string;
  /** Abbreviate from 1 萬 (default true). The only place numbers are abbreviated. */
  compact?: boolean;
  /** Written after the number: 元, 人, ms, %. */
  unit?: string;
  /** Digits after the decimal point, for the figure and its change (delta). Default 0 for the figure, 1 with unit="%"
   *  (a percentage has 1 decimal); the change then keeps 1 (%) or 2 (pt). */
  decimals?: number;
  /** Change versus the comparison period. */
  delta?: number;
  /** '%' (default) or 'pt' for percentage points. */
  deltaUnit?: '%' | 'pt';
  /** Which way is better: 'up' (default; revenue, users) or 'down' (error rate, response time, cost); sets good or bad
   *  from delta's sign. 'market': neither, a price move: the change in the market colors (red up, green down by default)
   *  and 「（上漲）」「（下跌）」 after the comparison. Default with sign="market": 'market'. */
  direction?: 'up' | 'down' | 'market';
  /** Overrides direction: whether this change is good (true) or bad (false), whatever its sign. */
  good?: boolean;
  /** Recent values for the sparkline. */
  spark?: number[];
  /** The comparison period after the change. Default 「較上週」. */
  compareLabel?: string;
  /** Makes the whole card a button that opens the details behind the figure (a Drawer, a page): a small arrow at its top
   *  right, a gray ground on hover. Do not wrap the card in a button of your own. */
  onClick?: () => void;
  /** What the button does, for screen readers: 「查看平均溫度的詳細分析」. Default 「查看（label）的詳細資料」. */
  actionLabel?: string;
  /** Its own class names. */
  className?: string;
  /** `compact`: a 22 px number for a top bar, no sparkline; with verdict and target below. `hero`: the one most important
   *  number of a page, 49 px, with spark as an 80 px area chart under it; two columns wide in a Grid. Default 'default' (31 px). */
  size?: 'default' | 'compact' | 'hero';
  /** How the figure is judged, in words: 「預測準確」(success), 「偏差變大」(warning), 「需要校正」(danger). Shown only
   *  when it is not success, in place of the target line and in its color; screen readers always hear it. `backticks` are code. */
  verdict?: { tone: 'success' | 'warning' | 'danger'; text: string };
  /** One gray line under the number, e.g. 「目標 ≤ 0.5 °C（示意）」; `backticks` are code. */
  target?: string;
}

/** Chinese in a figure (the 萬 and 億 of an abbreviated number) in the text font and drawn like the unit (smaller,
 *  muted); Geist Mono stays on the digits. */
function sansCjk(text: string): React.ReactNode[] {
  // The space before 萬 is the unit's margin (CSS), not a space as wide as a Geist Mono digit.
  return text.split(/\s*([\u2e80-\u9fff\uff00-\uffef]+)/).map((t, i) =>
    i % 2 ? (
      <span key={i} className="ui-kpi-cjk">
        {t}
      </span>
    ) : (
      t
    ),
  );
}

/** One figure with its change and a sparkline. It is a card: put several in a grid, not inside another Card. */
export function KpiCard(props: KpiCardProps) {
  const {
    label,
    value,
    unit,
    decimals = unit === '%' ? 1 : 0,
    delta,
    deltaUnit,
    sign,
    direction = sign === 'market' ? 'market' : 'up',
    good,
    spark,
    compareLabel,
    size = 'default',
    verdict,
    target,
    onClick,
    actionLabel,
    className,
  } = props;
  const compact = size === 'compact';
  const hero = size === 'hero';
  devWarn(compact && !!spark, 'KpiCard', 'size="compact" draws no sparkline, so spark is ignored. Drop spark, or use the default size.');
  devWarn(props.format === 'percent' && !unit, 'KpiCard', 'format=\'percent\' shows the number only; pass unit="%" for the smaller % after it.');
  const t = useCountUp(900);
  const missing = value === null || value === undefined || Number.isNaN(value);
  const figure = missing ? 0 : value;
  const text = (v: number) => (missing ? '-' : kpiText(v, { ...props, value: figure }, decimals));
  // With sign: + or − before the figure without its own; none, and no color, when it rounds to zero (as in Change).
  const dir = !sign || !/[1-9]/.test(text(figure)) ? null : figure > 0 ? 'up' : 'down';
  const signed = (v: number) => (sign ? (dir === 'up' ? '+' : dir ? MINUS : '') + text(Math.abs(v)) : text(v));
  const drawn = (v: number) => (
    <>
      {sign === 'market' && dir ? (
        <span className="ui-kpi-arrow">
          <TrendIcon up={dir === 'up'} />
        </span>
      ) : null}
      {sansCjk(signed(v))}
    </>
  );
  // Read as the word and the figure once (「上漲 NT$ 41,000」), as Change is.
  const marketWord = (d: 'up' | 'down' | null) => (d === 'up' ? tr('上漲') : d ? tr('下跌') : tr('持平'));
  const spoken = sign === 'market' ? marketWord(dir) + ' ' + text(Math.abs(figure)) : signed(figure);
  const nameRef = React.useRef<HTMLSpanElement>(null);
  const cut = useCut(nameRef, label);
  const valRef = React.useRef<HTMLDivElement>(null);
  const shown = [value, props.format, unit, decimals, props.compact, props.currency, I18N.locale, size, sign];
  const cutFigure = useFitText(valRef, shown);
  // A hero has a row of its own anyway.
  const wide = useWiderThanHalf(valRef, shown) && !hero;
  // No figure, no change of it either.
  const hasDelta = !missing && typeof delta === 'number';
  // The change follows decimals when it is given (decimals={1}: 「0.4 個百分點」, not 「0.40」).
  const dTxt = hasDelta
    ? deltaUnit === 'pt'
      ? tr('{n} 個百分點', { n: format.number(Math.abs(delta), props.decimals ?? 2) })
      : format.percent(Math.abs(delta), props.decimals ?? 1)
    : '';
  const up = hasDelta && delta > 0;
  const signedDelta = sign === 'market' && direction === 'market';
  // No change is neither good nor bad: no arrow, no word, muted.
  const flat = hasDelta && (delta === 0 || (signedDelta && !/[1-9]/.test(dTxt)));
  const isGood = good ?? (direction === 'down' ? hasDelta && delta < 0 : up);
  let sparkD: string | null = null;
  let area: { line: string; fill: string; y: number } | null = null;
  if (hero && spark && spark.length > 1) {
    // 300 by 80 stretched to the card's width; 4 px kept above and below so the 2 px line and the end dot fit.
    const mx = Math.max(...spark);
    const mn = Math.min(...spark);
    const pts = spark.map((v, i): Point => [(i * 300) / (spark.length - 1), mx === mn ? 40 : 76 - ((v - mn) / (mx - mn)) * 72]);
    const line = smoothPath(pts);
    area = { line, fill: line + ' L300,80 L0,80 Z', y: pts[pts.length - 1][1] };
  } else if (!compact && spark && spark.length > 1) {
    const mx = Math.max(...spark);
    const mn = Math.min(...spark);
    sparkD = smoothPath(spark.map((v, i): Point => [(i * 160) / (spark.length - 1), 32 - ((v - mn) / (mx - mn || 1)) * 28]));
  }
  const showUnit = !missing && unit && props.format !== 'money';
  const wholeFigure = signed(figure) + (showUnit ? ' ' + unit : '');
  const bad = verdict && verdict.tone !== 'success' ? verdict : null;
  const under = (bad ? (target ? tr('{v}（{t}）', { v: bad.text, t: target }) : bad.text) : target)?.replaceAll('`', '');
  const underRef = React.useRef<HTMLDivElement>(null);
  const cutUnder = useCut(underRef, under);
  // With onClick the button over the card takes the pointer: its Tooltip has everything that is cut off.
  const cutTexts = [cut && label, cutFigure && wholeFigure, cutUnder && under].filter(Boolean).join(tr('，'));
  return (
    <section className={cx('ui-kpi', compact && 'is-compact', hero && 'is-hero', wide && 'is-wide', onClick && 'is-action', className)}>
      <div className="ui-kpi-label">
        {/* Cut off: the whole name in a Tooltip, on the button over the card when there is one (it takes the pointer). */}
        <Tooltip label={label} wrap describe={false} tap disabled={!cut || !!onClick}>
          <span ref={nameRef} className="ui-kpi-name" tabIndex={cut && !onClick ? 0 : undefined}>
            {label}
          </span>
        </Tooltip>
        {onClick ? <Icon name="caret-right" size={14} className="ui-kpi-go" /> : null}
      </div>
      <Tooltip label={wholeFigure} wrap describe={false} tap disabled={!cutFigure || !!onClick}>
        <div
          ref={valRef}
          className={cx('ui-kpi-value', missing && 'is-missing', cutFigure && 'is-cut', !missing && dir && `is-${sign}-${dir}`)}
          tabIndex={cutFigure && !onClick ? 0 : undefined}
        >
          {/* The final figure for screen readers, as text (an aria-label on a div without a role is not read); the
            counting figure is hidden from them. */}
          <span className="ui-visually-hidden">{missing ? tr('無資料') : spoken + (showUnit ? ' ' + unit : '')}</span>
          <span className="ui-kpi-num" aria-hidden="true">
            <span className="ui-kpi-sizer">{drawn(figure)}</span>
            <span className="ui-kpi-live">{drawn(figure * t)}</span>
          </span>
          {showUnit ? (
            <span className="ui-kpi-unit" aria-hidden="true">
              {unit}
            </span>
          ) : null}
        </div>
      </Tooltip>
      {sparkD ? (
        <svg className="ui-kpi-spark" width="100%" height={36} viewBox="0 0 160 36" preserveAspectRatio="none" aria-hidden="true">
          <path d={sparkD} fill="none" stroke="var(--chart-1)" strokeWidth={2} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
      ) : null}
      {hasDelta ? (
        <div className="ui-kpi-delta">
          <span className={cx('ui-kpi-change', flat ? 'is-flat' : direction === 'market' ? (up ? 'is-rise' : 'is-fall') : isGood ? 'is-good' : 'is-bad')}>
            {flat ? null : (
              <>
                <TrendIcon up={up} />{' '}
              </>
            )}
            {/* With sign, the change has its + or − too; the word is for screen readers. */}
            {signedDelta ? <span className="ui-visually-hidden">{marketWord(flat ? null : up ? 'up' : 'down') + ' '}</span> : null}
            {signedDelta && !flat ? <span aria-hidden="true">{digits(up ? '+' : MINUS)}</span> : null}
            {digits(dTxt)}
          </span>
          {/* Good or bad is not only a colour (WCAG 1.4.1): the word follows the comparison period, muted. */}
          <span className="ui-kpi-note">
            {(compareLabel || tr('較上週')) +
              (flat || signedDelta ? '' : direction === 'market' ? (up ? tr('（上漲）') : tr('（下跌）')) : isGood ? tr('（改善）') : tr('（變差）'))}
          </span>
        </div>
      ) : null}
      {verdict || target ? (
        // One line, cut with 「…」, in a ConsoleLayout with fixedTop; elsewhere it wraps.
        <Tooltip label={under ?? ''} wrap describe={false} tap disabled={!cutUnder || !!onClick}>
          <div ref={underRef} className={cx('ui-kpi-target', bad && 'ui-kpi-verdict is-' + bad.tone)} tabIndex={cutUnder && !onClick ? 0 : undefined}>
            {verdict && !bad ? <span className="ui-visually-hidden">{codeText(verdict.text + tr('，'))}</span> : null}
            {codeText(bad ? (target ? tr('{v}（{t}）', { v: bad.text, t: target }) : bad.text) : target)}
          </div>
        </Tooltip>
      ) : null}
      {area ? (
        <div className="ui-kpi-area" aria-hidden="true">
          <svg width="100%" height="100%" viewBox="0 0 300 80" preserveAspectRatio="none">
            <path className="ui-kpi-area-fill" d={area.fill} />
            <path d={area.line} fill="none" stroke="var(--chart-1)" strokeWidth={2} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {/* An HTML dot: an SVG circle would stretch with the chart. */}
          <span className="ui-kpi-area-dot" style={{ top: (area.y / 80) * 100 + '%' }} />
        </div>
      ) : null}
      {/* Over the card rather than around it: the figure and its change stay readable text, not the button's name. */}
      {onClick ? (
        <Tooltip label={cutTexts} wrap describe={false} disabled={!cutTexts}>
          <button type="button" className="ui-kpi-open" aria-label={actionLabel ?? tr('查看{name}的詳細資料', { name: label })} onClick={onClick} />
        </Tooltip>
      ) : null}
    </section>
  );
}

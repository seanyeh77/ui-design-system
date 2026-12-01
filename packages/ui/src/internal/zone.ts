// What ZoneMap and FloorPlan share: the heat range, and a zone's fill, figure, state and accessible name.
import { format } from '../format';
import { tr } from '../i18n';
import { heatToken, textOn } from '../theme';

/** The fields of a zone both maps read. */
interface ZoneText {
  name: string;
  value?: number | null;
  unit?: string;
  decimals?: number;
  signed?: boolean;
  fill?: string;
  tone?: 'normal' | 'warning' | 'danger';
  state?: string;
  forecast?: boolean;
  detail?: string;
}

/** Data tokens whose text color comes from CSS (it follows the theme); other fills are measured with textOn(). */
export const DATA_TOKEN = /^(heat-[1-7]|diverge-(neg|pos)(-strong)?|diverge-zero|chart-[1-4])$/;

/** The heat range: min and max when given, else the zones' own smallest and largest value. One value alone (or all
 *  equal) gets that value ± 1, so it lands in the middle of the scale. */
export function heatRange(zones: readonly { value?: number | null }[], min?: number, max?: number): [number, number] {
  const values = zones.map((z) => z.value).filter((v): v is number => v != null && Number.isFinite(v));
  const lo = min ?? (values.length ? Math.min(...values) : 0);
  const hi = max ?? (values.length ? Math.max(...values) : 1);
  return hi > lo ? [lo, hi] : [lo - 1, lo + 1];
}

/** A figure with its decimals; signed, a positive one gets 「+」. A value that rounds to zero has no sign (never 「-0.0」). */
export function signedNumber(v: number, decimals: number, signed = false): string {
  const r = Number(v.toFixed(decimals));
  const shown = r === 0 ? 0 : v;
  return (signed && r > 0 ? '+' : '') + format.number(shown, decimals);
}

/** True when the zone has no data: a dashed outline, not selectable. */
export const noData = (z: ZoneText): boolean => z.value == null && !z.forecast;

/** The fill (token name or color), its CSS background, the text color for a fill that is not a data token, the state
 *  in words (the warning icon goes before it when alert), the figure, the figure with its unit, and the accessible name: name, figure,
 *  state, `extra`, detail, `after`. */
export function zoneText(z: ZoneText, min: number, max: number, extra: string[] = [], after: string[] = []) {
  const tone = z.tone ?? 'normal';
  const fill = z.fill ?? (z.value != null ? heatToken(z.value, min, max) : 'surface-sub');
  const bg = /^[a-z][a-z0-9-]*$/.test(fill) ? `var(--${fill})` : fill;
  const stateWord = z.state ?? (z.forecast ? tr('預測') : tr('正常'));
  const state = stateWord;
  const alert = tone !== 'normal';
  const figure = z.value != null ? signedNumber(z.value, z.decimals ?? 1, z.signed) : '-';
  const reading = figure + (z.unit ? ' ' + z.unit : '');
  const label = [z.name, reading, stateWord, ...extra, z.detail, ...after].filter(Boolean).join(tr('，'));
  const color = DATA_TOKEN.test(fill) ? undefined : textOn(fill);
  return { tone, fill, bg, color, state, alert, figure, reading, label };
}

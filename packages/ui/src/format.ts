import { I18N, isZhTW, tr } from './i18n';

/* Dates and numbers for the current locale (setLocale). zh-TW follows the design system's rules
   (2026/11/04（三）, 24-hour clock, NT$ 1,280, 萬 and 億 in KPI cards); other locales use Intl's conventions. */

export type Decimals = number | 'money' | 'percent' | 'size' | 'count';

const DECIMALS = { money: 0, percent: 1, size: 1, count: 0 } as const;

const pad2 = (n: number): string => String(n).padStart(2, '0');

function locale(): string {
  return I18N.locale;
}

/** zh-TW: 2026/11/04（三）. Other locales: their short date with weekday. */
function date(d: Date | null | undefined, o: { weekday?: boolean; long?: boolean } = {}): string {
  if (!d) return '';
  const wd = o.weekday !== false;
  if (o.long) return new Intl.DateTimeFormat(I18N.locale, { year: 'numeric', month: 'long', day: 'numeric', weekday: wd ? 'long' : undefined }).format(d);
  if (isZhTW()) return fmtDate(d) + (wd ? `（${new Intl.DateTimeFormat('zh-TW', { weekday: 'narrow' }).format(d)}）` : '');
  return new Intl.DateTimeFormat(I18N.locale, { year: 'numeric', month: '2-digit', day: '2-digit', weekday: wd ? 'short' : undefined }).format(d);
}

/** zh-TW: 24-hour 15:57. Other locales: their own clock. */
function time(d: Date | null | undefined): string {
  if (!d) return '';
  return new Intl.DateTimeFormat(
    I18N.locale,
    isZhTW() ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : { hour: 'numeric', minute: '2-digit' },
  ).format(d);
}

function dateTime(d: Date | null | undefined, o?: { weekday?: boolean }): string {
  if (!d) return '';
  // zh-TW: the full-width 「）」 already leaves half a character of room, so no space after it: 2026/11/04（三）13:00.
  const day = date(d, o);
  return isZhTW() && day.endsWith('）') ? day + time(d) : `${day} ${time(d)}`;
}

/** Whole local calendar days from d to now: 1 for any time yesterday, whatever the hour. */
function dayDiff(d: Date, now: Date): number {
  // Through UTC dates of the local day, so a 23-hour or 25-hour day (daylight saving) still counts as one.
  const day = (x: Date) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate());
  return Math.round((day(now) - day(d)) / 86400000);
}

/** Under 1 hour: 「現在」 or 「5 分鐘前」. The same calendar day: 「2 小時前」. An earlier day: by calendar days, 「昨天」
 *  for any time yesterday (also 30 minutes before midnight seen after it, once an hour has passed), 「3 天前」 up to 6
 *  days. 7 calendar days or more, or more than 60 s in the future: the full date and time. Up to 60 s in the future (one
 *  clock running a little ahead of the other) reads like the last minute. Pass now to test. */
function relative(d: Date | null | undefined, now: Date = new Date()): string {
  if (!d) return '';
  const s = (now.getTime() - d.getTime()) / 1000;
  const days = dayDiff(d, now);
  const rt = new Intl.RelativeTimeFormat(I18N.locale, { numeric: 'auto' });
  if (s >= -60 && s < 60) return rt.format(0, 'second');
  if (s < 0 || days >= 7) return dateTime(d);
  if (s < 3600) return rt.format(-Math.floor(s / 60), 'minute');
  if (days === 0) return rt.format(-Math.floor(s / 3600), 'hour');
  return rt.format(-days, 'day');
}

function month(d: Date): string {
  return new Intl.DateTimeFormat(I18N.locale, { year: 'numeric', month: 'long' }).format(d);
}

/** Week starts on Sunday for zh-TW; other locales use Intl's week info when the browser has it. */
function firstDay(): number {
  if (isZhTW()) return 0;
  try {
    const l = new Intl.Locale(I18N.locale) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
    const w = l.getWeekInfo ? l.getWeekInfo() : l.weekInfo;
    if (w?.firstDay) return w.firstDay % 7;
  } catch {
    /* older browsers have no week info */
  }
  return 0;
}

/** Narrow weekday names, starting from firstDay(). */
function weekdays(): string[] {
  const fd = firstDay();
  const f = new Intl.DateTimeFormat(I18N.locale, { weekday: 'narrow' });
  // 2026/11/01 is a Sunday.
  return Array.from({ length: 7 }, (_, i) => f.format(new Date(2026, 10, 1 + ((fd + i) % 7))));
}

/** The minus sign of shown numbers: U+2212 「−」, not the hyphen 「-」 (it reads as 「minus」 and lines up with 「+」).
 *  A formatted number has no other hyphen, so every one is the sign. Copied text goes back to 「-」 (plainMinus), so
 *  spreadsheets and scripts still read it as a number. */
export const MINUS = '\u2212';
const minus = (s: string): string => s.replace(/[-\u2212]/g, MINUS);
/** Text for the clipboard: 「−」 back to the hyphen 「-」, which spreadsheets and scripts parse as a minus sign. */
export const plainMinus = (s: string): string => s.replace(/\u2212/g, '-');

/** Decimals by unit: money 0, percent 1, size 1, count 0; pass a number to force it. */
function number(v: number, dec?: Decimals): string {
  const dd = typeof dec === 'number' ? dec : dec ? DECIMALS[dec] : 0;
  return minus(new Intl.NumberFormat(I18N.locale, { minimumFractionDigits: dd, maximumFractionDigits: dd }).format(v));
}

function percent(v: number, dec = 1): string {
  return minus(new Intl.NumberFormat(I18N.locale, { style: 'percent', minimumFractionDigits: dec, maximumFractionDigits: dec }).format(v / 100));
}

/** Only KPI cards abbreviate: 1,284 萬 in zh-TW (萬、億), 12.8M in English.
 *  like: format v with the unit and decimals that `like` gets, so a counting KPI keeps its width. */
function compact(v: number, like?: number): string {
  const ref = like ?? v;
  if (Math.abs(ref) < 1e4) return number(v);
  if (/^zh/i.test(I18N.locale)) {
    const a = Math.abs(ref);
    // 99,999,999 rounds to 10,000.0 萬: write it as 1 億.
    const [unit, div, maxDec] = Math.round(a / 1e3) >= 1e5 ? (['億', 1e8, 2] as const) : (['萬', 1e4, 1] as const);
    const finalStr = new Intl.NumberFormat(I18N.locale, { maximumFractionDigits: maxDec }).format(a / div);
    const sign = v < 0 ? MINUS : '';
    if (like === undefined) return `${sign}${finalStr}\u00a0${unit}`;
    const digits = (finalStr.split('.')[1] || '').length;
    return `${sign}${new Intl.NumberFormat(I18N.locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(Math.abs(v) / div)}\u00a0${unit}`;
  }
  const nf = new Intl.NumberFormat(I18N.locale, { notation: 'compact', maximumFractionDigits: 1 });
  if (like === undefined) return minus(nf.format(v));
  const parts = nf.formatToParts(ref);
  let num = '';
  let dec = '';
  for (const pt of parts) {
    if (pt.type === 'integer') num += pt.value;
    if (pt.type === 'fraction') {
      num += '.' + pt.value;
      dec = pt.value;
    }
  }
  const mant = parseFloat(num) || 1;
  const scale = 10 ** Math.round(Math.log10(Math.abs(ref) / mant));
  const inner = new Intl.NumberFormat(I18N.locale, { minimumFractionDigits: dec.length, maximumFractionDigits: dec.length }).format(Math.abs(v) / scale);
  let done = false;
  const body = parts
    .map((pt) => {
      if (pt.type === 'integer' || pt.type === 'group' || pt.type === 'decimal' || pt.type === 'fraction') {
        if (done) return '';
        done = true;
        return inner;
      }
      return pt.value;
    })
    .join('');
  return minus((v < 0 && ref >= 0 ? '-' : '') + body);
}

/** zh-TW with TWD: NT$ 1,280 (a no-break space after NT$), negatives −NT$ 1,280 (U+2212). zh-TW with another currency:
 *  its prefix and decimals, US$ 2,980.00. Other locales and currencies: Intl's own symbol and order. */
function money(v: number, o: { currency?: string; compact?: boolean; like?: number } = {}): string {
  const cur = o.currency || I18N.currency;
  const body = o.compact ? compact(Math.abs(v), o.like !== undefined ? Math.abs(o.like) : undefined) : number(Math.abs(v), 'money');
  if (isZhTW() && cur === 'TWD') return `${v < 0 ? MINUS : ''}NT$\u00a0${body}`;
  if (o.compact) return `${v < 0 ? MINUS : ''}${body}\u00a0${cur}`;
  // zh-TW, another currency: its own prefix (US$, HK$, €, ¥), a no-break space as after NT$, and the currency's own
  // decimals (US$ 2,980.00, ¥ 2,980).
  if (isZhTW()) {
    const parts = new Intl.NumberFormat(I18N.locale, { style: 'currency', currency: cur, currencyDisplay: 'symbol' }).formatToParts(Math.abs(v));
    const symbol = parts
      .filter((x) => x.type === 'currency')
      .map((x) => x.value)
      .join('');
    const num = parts
      .filter((x) => ['integer', 'group', 'decimal', 'fraction'].includes(x.type))
      .map((x) => x.value)
      .join('');
    return `${v < 0 ? MINUS : ''}${symbol}\u00a0${num}`;
  }
  return minus(
    new Intl.NumberFormat(I18N.locale, {
      style: 'currency',
      currency: cur,
      // narrowSymbol writes TWD as a bare 「$」, which reads as dollars: keep 「NT$」 (docs: 英文介面顯示 NT$486,000).
      currencyDisplay: cur === 'TWD' ? 'symbol' : 'narrowSymbol',
      minimumFractionDigits: 0,
      maximumFractionDigits: cur === 'TWD' || cur === 'JPY' ? 0 : 2,
    }).format(v),
  );
}

/** Bytes to 「186 KB」「54.9 MB」「1.2 GB」, with a no-break space (U+00A0) so the unit never wraps away. */
export function fileSize(b: number | null | undefined): string {
  if (b == null || Number.isNaN(b)) return '';
  // An empty file is 0 KB; anything else at least 1 KB.
  // Compare after rounding: 1,048,500 bytes rounds to 1,024 KB, so it is written 「1.0 MB」.
  if (Math.round(b / 1024) < 1024) return number(b === 0 ? 0 : Math.max(1, Math.round(b / 1024))) + '\u00a0KB';
  if (Math.round((b / 1048576) * 10) < 10240) return number(b / 1048576, 1) + '\u00a0MB';
  return number(b / 1073741824, 1) + '\u00a0GB';
}

/** Seconds as a clock-style length: under 1 h 「46:42」「1:30」 (minutes not zero-padded), 1 h or more 「1:54:49」.
 *  Rounded to the second. Negative, NaN or missing: 「—」. */
function duration(seconds: number | null | undefined): string {
  if (seconds == null || Number.isNaN(seconds) || seconds < 0 || !Number.isFinite(seconds)) return '—';
  const t = Math.round(seconds);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return h ? `${h}:${pad2(m)}:${pad2(s)}` : `${m}:${pad2(s)}`;
}

/** Shortens a path: keeps the first segment and the last two, 「src/…/hooks/ops.c:58」. */
function path(p: string | null | undefined, o: { head?: number; tail?: number } = {}): string {
  const head = o.head ?? 1;
  const tail = o.tail ?? 2;
  const parts = String(p ?? '').split('/');
  return parts.length > head + tail ? `${parts.slice(0, head).join('/')}/…/${parts.slice(-tail).join('/')}` : String(p ?? '');
}

/** A part of a whole, as shown: 「1 / 1 個」「6 / 6 筆」, or 「1 / 5」 without a unit. Give screen readers
 *  `fractionLabel` with it: they read the slash as 「斜線」. */
function fraction(n: number, total: number, unit?: string): string {
  return tr(unit ? '{n} / {total} {unit}' : '{n} / {total}', { n: number(n), total: number(total), unit: unit ?? '' });
}

/** The same fraction as read aloud: 「1 個中的 1 個」「6 筆中的 6 筆」, or 「5 中的 1」 without a unit (English:
 *  「1 of 1」). For `aria-label`, or for visually hidden text beside the shown fraction. */
function fractionLabel(n: number, total: number, unit?: string): string {
  return tr(unit ? '{total} {unit}中的 {n} {unit}' : '{total} 中的 {n}', { n: number(n), total: number(total), unit: unit ?? '' });
}

/** Every date, number, amount, size and path shown in the UI goes through these. */
export const format = {
  locale,
  date,
  time,
  dateTime,
  relative,
  month,
  weekdays,
  firstDay,
  number,
  percent,
  compact,
  money,
  fileSize,
  duration,
  path,
  fraction,
  fractionLabel,
};

/* Calendar helpers (local dates, no time). */
export const fmtDate = (d: Date | null | undefined): string => (d ? `${d.getFullYear()}/${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}` : '');

export function parseDate(s: string | null | undefined): Date | null {
  const m = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(s || '');
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getMonth() === +m[2] - 1 ? d : null;
}

export const sameDay = (a: Date | null | undefined, b: Date | null | undefined): boolean =>
  !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const dayAdd = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

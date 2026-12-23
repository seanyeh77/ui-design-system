import { format, toDate } from '../../format';
import { nodeText } from '../../internal/util';
import type { DataTableColumn, DataTableFilter, DataTableProps, FilterValue, RangeValue, ResolvedFilter, Row } from './types';

/* Search, filters and the URL for DataTable. Filters apply at once; every option shows how many rows it would leave;
   search covers every column and marks the matching text; the conditions go into the URL. */

const field = <R extends Row>(row: R, key: string): unknown => (row as Record<string, unknown>)[key];

/** Cell text: money as NT$ 1,280, dates as 2026/11/04（三）, numbers with their unit after them. */
export function cellText<R extends Row>(c: DataTableColumn<R>, v: unknown): string {
  if (isMissing(v)) return '-';
  // 'YYYY-MM-DD' is that calendar day in any time zone (toDate).
  const asDate = () => toDate(v);
  // sign: a positive figure is written with 「+」 (the minus comes from format).
  const plus = c.sign && typeof v === 'number' && Number(v.toFixed(c.format === 'money' ? 0 : (c.decimals ?? 0))) > 0 ? '+' : '';
  if (c.format === 'money') return plus + format.money(Number(v), { currency: c.currency });
  if (c.format === 'date') return format.date(asDate());
  if (c.format === 'dateTime') return format.dateTime(asDate());
  if (c.format === 'relative') return format.relative(asDate());
  if (c.format === 'duration') return format.duration(Number(v));
  // percent fixes the decimals only; the % comes from unit, as in KpiCard.
  const n =
    c.format === 'percent'
      ? format.number(Number(v), c.decimals ?? 'percent')
      : c.numeric && typeof v === 'number'
        ? format.number(v, c.decimals ?? (c.unit === 'GB' || c.unit === 'MB' ? 'size' : 0))
        : String(v);
  return plus + (c.unit ? `${n} ${c.unit}` : n);
}

/** No value: null, undefined, an empty string or not a number. The cell shows 「-」 and the row sorts last. */
export const isMissing = (v: unknown): boolean => v === null || v === undefined || v === '' || (typeof v === 'number' && Number.isNaN(v));

/** A row's cell text: the column's own valueText (with its unit), else the field formatted. */
export function rowText<R extends Row>(c: DataTableColumn<R>, row: R): string {
  const v = field(row, c.key);
  if (!c.valueText || isMissing(v)) return cellText(c, v);
  const t = c.valueText(row);
  return c.unit ? `${t} ${c.unit}` : t;
}

/** Date formats: shown as dates, written as <time>, sorted by time. */
export const DATE_FORMATS = ['date', 'dateTime', 'relative'] as const;
export const isDateCol = <R extends Row>(c: DataTableColumn<R>): boolean => (DATE_FORMATS as readonly string[]).includes(c.format ?? '');

/** A cell value as a Date, or null when it is missing or not a date. */
export const asDate = (v: unknown): Date | null => toDate(v);

/** The filters with defaults: list type, multiple, and options from the rows' distinct values. */
export function resolveFilters<R extends Row>(filters: DataTableFilter<R>[], rows: R[]): ResolvedFilter<R>[] {
  return filters.map((f) => {
    let options = f.options;
    if ((f.type ?? 'list') === 'list' && !options) {
      const seen = new Set<string>();
      options = [];
      for (const r of rows) {
        const v = field(r, f.key);
        if (v != null && !seen.has(String(v))) {
          seen.add(String(v));
          options.push({ value: String(v), label: String(v) });
        }
      }
    }
    return { ...f, type: f.type ?? 'list', multiple: f.multiple ?? true, options: options ?? [] };
  });
}

const isRange = (v: FilterValue): v is RangeValue => !Array.isArray(v);

export function isActive(v: FilterValue | undefined): boolean {
  if (!v) return false;
  return isRange(v) ? (v.min !== '' && v.min != null) || (v.max !== '' && v.max != null) : v.length > 0;
}

export function matches<R extends Row>(f: ResolvedFilter<R>, row: R, v: FilterValue | undefined): boolean {
  if (!v || !isActive(v)) return true;
  if (f.match) return f.match(row, v);
  const x = field(row, f.key);
  if (isRange(v)) {
    const k = f.scale || 1;
    const mn = parseFloat(v.min);
    const mx = parseFloat(v.max);
    const n = Number(x);
    return !(!Number.isNaN(mn) && n < mn * k) && !(!Number.isNaN(mx) && n > mx * k);
  }
  return v.includes(String(x));
}

export function searchHit<R extends Row>(row: R, cols: DataTableColumn<R>[], filters: ResolvedFilter<R>[], q: string, keys?: string[]): boolean {
  const ql = q.toLowerCase();
  return cols.some((c) => {
    if (keys && !keys.includes(c.key)) return false;
    const raw = field(row, c.key);
    let t = c.searchText ? c.searchText(row) : c.render ? '' : rowText(c, row);
    const opt = filters.find((x) => x.key === c.key)?.options.find((o) => o.value === String(raw));
    if (opt) t += ' ' + opt.label;
    if (!t && c.render) t = raw == null ? '' : String(raw);
    if (c.secondary) t += ' ' + nodeText(c.secondary(row));
    return t.toLowerCase().includes(ql);
  });
}

const param = (prefix: string | undefined, key: string) => (prefix ? prefix + '.' : '') + key;

/** Puts the query into the address without a history entry; nothing where there is no window.history (a server, a
 *  sandbox without it) or the browser refuses (a sandboxed frame). */
function replaceSearch(s: string): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    window.history.replaceState(window.history.state, '', window.location.pathname + (s ? '?' + s : '') + window.location.hash);
  } catch {
    /* the address cannot change here: search and filters still work, only the URL does not keep them */
  }
}

/** Whether the toolbar has a search field. */
export const hasSearchField = <R extends Row>(p: DataTableProps<R>): boolean => p.search !== false && p.toolbar !== false;

/** The names of the URL parameters a table writes. */
export function urlParams<R extends Row>(prefix: string | undefined, filters: ResolvedFilter<R>[], searches: boolean, sorts: boolean): string[] {
  const keys = filters.flatMap((f) => (f.type === 'range' ? [f.key + '_min', f.key + '_max'] : [f.key]));
  return [...(searches ? ['q'] : []), ...keys, ...(sorts ? ['sort'] : [])].map((k) => param(prefix, k));
}

/** The search (searches: the table has a search field) and filter values from the URL (?q=…&status=a,b&size_min=10). */
export function readUrl<R extends Row>(
  prefix: string | undefined,
  filters: ResolvedFilter<R>[],
  searches: boolean,
): { q: string; values: Record<string, FilterValue> } {
  const values: Record<string, FilterValue> = {};
  const sp = new URLSearchParams(location.search);
  for (const f of filters) {
    if (f.type === 'range') {
      const a = sp.get(param(prefix, f.key + '_min'));
      const b = sp.get(param(prefix, f.key + '_max'));
      if (a || b) values[f.key] = { min: a || '', max: b || '' };
    } else {
      const v = sp.get(param(prefix, f.key));
      if (v) values[f.key] = v.split(',');
    }
  }
  return { q: (searches && sp.get(param(prefix, 'q'))) || '', values };
}

/** Writes search and filters into the URL without adding a history entry. q undefined: the table has no search field, so
 *  the parameter is left as it is. */
export function writeUrl<R extends Row>(
  prefix: string | undefined,
  filters: ResolvedFilter<R>[],
  values: Record<string, FilterValue>,
  q: string | undefined,
): void {
  const sp = new URLSearchParams(location.search);
  const set = (k: string, v: string | undefined) => (v ? sp.set(param(prefix, k), v) : sp.delete(param(prefix, k)));
  if (q !== undefined) set('q', q);
  for (const f of filters) {
    const v = values[f.key];
    if (f.type === 'range') {
      set(f.key + '_min', v && isRange(v) ? v.min : undefined);
      set(f.key + '_max', v && isRange(v) ? v.max : undefined);
    } else set(f.key, v && !isRange(v) && v.length ? v.join(',') : undefined);
  }
  const s = sp.toString();
  replaceSearch(s);
}

/** One level of a multi-column sort; the first one decides, the next only between rows the first finds equal. */
export interface SortLevel {
  key: string;
  dir: 'asc' | 'desc';
}

/** The sort from the URL (?sort=prog,-dt: in order, a leading - is descending); null when the URL has none. */
export function readSort(prefix: string | undefined): SortLevel[] | null {
  const v = new URLSearchParams(location.search).get(param(prefix, 'sort'));
  if (v == null) return null;
  return v
    .split(',')
    .filter(Boolean)
    .map((t) => (t.startsWith('-') ? { key: t.slice(1), dir: 'desc' as const } : { key: t, dir: 'asc' as const }));
}

/** Writes the sort into the URL without a history entry; nothing when it is the table's default. */
export function writeSort(prefix: string | undefined, levels: SortLevel[], initial: SortLevel[]): void {
  const sp = new URLSearchParams(location.search);
  const text = (l: SortLevel[]) => l.map((s) => (s.dir === 'desc' ? '-' : '') + s.key).join(',');
  if (text(levels) === text(initial)) sp.delete(param(prefix, 'sort'));
  else sp.set(param(prefix, 'sort'), text(levels));
  const s = sp.toString();
  replaceSearch(s);
}

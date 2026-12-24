import { tr } from '../i18n';

// Named categories in chart-1, 2, 3, 5, 6, 7; chart-4, the neutral warm grey, for 「其他」 and whatever comes after six.
const NAMED = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-5)', 'var(--chart-6)', 'var(--chart-7)'];
export const OTHER = 'var(--chart-4)';

/** Each category's color, by its place in the list. The one source for DonutChart, BarList and ChartSwatch, so the
 *  same list gets the same colors in all of them. Seven categories are seven colors; from the eighth on DonutChart
 *  groups them as 「其他」, and they have its color here. */
export function categoryColors(labels: string[]): string[] {
  const other = tr('其他');
  let k = 0;
  return labels.map((l) => (l === other ? OTHER : (NAMED[k++] ?? OTHER)));
}

import { categoryColors } from '../../internal/categories';
import { seriesColor } from '../../internal/chart';
import { devWarn } from '../../internal/dev';

export type ChartSwatchProps =
  | {
      /** The same array the DonutChart (`data`) or BarList (`items`, colors="category") got, in the same order. */
      data: readonly { label: string }[];
      /** Which of them this is. One that DonutChart grouped into 「其他」 has the color of 「其他」. */
      label: string;
      /** Not with data and label: they already say which color. */
      color?: never;
    }
  | {
      /** Which chart color, 1 to 7: a LineChart or BarChart series' place, or the `color` it was given. */
      color: 1 | 2 | 3 | 4 | 5 | 6 | 7;
      data?: never;
      label?: never;
    };

/** The small square of a chart's legend, for a page's own text: before a name in a table cell, in the color that name
 *  has in the chart beside it. Shows only: always write the name after it. */
export function ChartSwatch({ data, label, color }: ChartSwatchProps) {
  const at = data ? data.findIndex((d) => d.label === label) : -1;
  devWarn(
    () => !!data && at < 0,
    'ChartSwatch',
    `「${label}」 is not in data, so it has no color and the square is empty. Pass the same data as the chart, and one of its labels.`,
  );
  const fill = data ? categoryColors(data.map((d) => d.label))[at] : seriesColor((color ?? 1) - 1);
  return <span className="ui-chart-swatch is-inline" style={{ background: fill }} aria-hidden="true" />;
}

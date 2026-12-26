import * as React from 'react';
import { Link } from '../Link/Link';
import { cx } from '../../internal/util';

export interface DetailListItem {
  /** The field's name. */
  label: string;
  /** The value: text or any element (InlineCode, Tag, Badge). With `href`, plain text that names where it goes. */
  value: React.ReactNode;
  /** Makes the value a Link and the whole row a 48 px tall target that opens it. */
  href?: string;
  /** With `href`: another site, opened in a new tab (Link's `external`). */
  external?: boolean;
}

export interface DetailListProps {
  /** The rows: a label and its value each. */
  items: DetailListItem[];
  /** rows (default): one fact per row, the label left of its value (above it under 600 px). columns: 3 to 6 facts with
   *  short values side by side, the label above its value, as many columns as fit (two on a phone). */
  layout?: 'rows' | 'columns';
  /** The label column of `rows`. 'auto' (default): as wide as the longest label (at most 40 %), 24 px before the values;
   *  a number: that many px. Under 600 px labels go above. */
  labelWidth?: 'auto' | number;
  /** small (default): 14 px. body: the value's size (16 px). Under 600 px labels stay 14 px. */
  labelSize?: 'small' | 'body';
  /** Extra class on the root element. */
  className?: string;
}

/** Labelled facts about one item: label beside the value when there is room, above it under 600 px, or short facts side
 *  by side (`layout="columns"`). An item with `href` opens its link from anywhere on it. */
export function DetailList({ items, layout = 'rows', labelWidth, labelSize, className }: DetailListProps) {
  const columns = layout === 'columns';
  const fixed = !columns && typeof labelWidth === 'number';
  return (
    <dl
      className={cx('ui-dl', columns && 'is-columns', fixed && 'is-fixed', labelSize === 'body' && 'is-body', className)}
      style={fixed ? ({ '--dl-label': labelWidth + 'px' } as React.CSSProperties) : undefined}
    >
      {items.map((it, i) =>
        it.href ? (
          <div
            key={i}
            className="ui-dl-item has-link"
            // The row is the touch target: a click outside the link opens it too (keyboard users Tab to the link).
            onClick={(e) => {
              const a = e.currentTarget.querySelector('a');
              if (a && !a.contains(e.target as Node) && !window.getSelection()?.toString()) a.click();
            }}
          >
            <dt>{it.label}</dt>
            <dd>
              <Link href={it.href} external={it.external}>
                {it.value}
              </Link>
            </dd>
          </div>
        ) : (
          <div key={i} className="ui-dl-item">
            <dt>{it.label}</dt>
            <dd>{it.value}</dd>
          </div>
        ),
      )}
    </dl>
  );
}

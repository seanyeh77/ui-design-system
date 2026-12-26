import * as React from 'react';
import { tr } from '../../i18n';
import { Clamp, type Cut } from '../../internal/clamp';
import { cx } from '../../internal/util';

export interface ItemListItem {
  /** What the item is called. */
  name: React.ReactNode;
  /** One line under the name; a long one wraps in full. */
  description?: React.ReactNode;
  /** A short fact at the right: a count with its unit (「18 個函式」), a time, a place. */
  value?: React.ReactNode;
  /** The item needs attention: its value takes the status color, and it goes first, under 「需要注意」. */
  tone?: 'warning' | 'danger';
}

export interface ItemListProps {
  /** The items, in order. */
  items: ItemListItem[];
  /** The names are code (paths, functions, commands): monospaced. */
  code?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

// Over MAX items the list shows SHOWN and a button with the number left out; one or two more are not worth a button.
const SHOWN = 8;
const MAX = 10;

/** Similar items, each a name, a description and one short fact at the right, on a soft ground without lines. Items
 *  with a `tone` go first; over 10 items the first 8 show, and a button shows the rest in place. */
export function ItemList({ items, code, className }: ItemListProps) {
  const uid = React.useId();
  const flagged = items.filter((it) => it.tone);
  const others = items.filter((it) => !it.tone);
  const groups =
    flagged.length && others.length
      ? [
          { label: tr('需要注意'), items: flagged },
          { label: tr('其他'), items: others },
        ]
      : [{ label: undefined, items }];
  const measure = (el: HTMLElement): Cut => {
    if (items.length <= MAX) return null;
    const last = el.querySelectorAll('.ui-il-row')[SHOWN - 1];
    const height = last ? Math.round(last.getBoundingClientRect().bottom - el.getBoundingClientRect().top) : 0;
    return height > 0 ? { height, label: tr('顯示其餘 {n} 個', { n: items.length - SHOWN }) } : null;
  };
  return (
    <div className={cx('ui-il', code && 'is-code', className)}>
      <Clamp measure={measure}>
        {groups.map((g, i) => (
          <React.Fragment key={i}>
            {g.label ? (
              <p id={uid + i} className="ui-il-cap">
                {g.label}
              </p>
            ) : null}
            <ul className="ui-il-list" aria-labelledby={g.label ? uid + i : undefined}>
              {g.items.map((it, j) => (
                <li key={j} className="ui-il-row">
                  <div className="ui-il-main">
                    <div className="ui-il-name">{it.name}</div>
                    {it.description != null ? <div className="ui-il-desc">{it.description}</div> : null}
                  </div>
                  {it.value != null ? <div className={cx('ui-il-value', it.tone && 'is-' + it.tone)}>{it.value}</div> : null}
                </li>
              ))}
            </ul>
          </React.Fragment>
        ))}
      </Clamp>
    </div>
  );
}

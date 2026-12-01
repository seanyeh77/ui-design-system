import * as React from 'react';
import { cx } from '../../internal/util';
import { SepDot } from '../../internal/glyphs';

export interface InfoLineProps {
  /** The parts, in order: 「2026/11/04（三）」「0050」「120 股」. Empty ones (null, false, '') are left out. */
  items: React.ReactNode[];
  /** Extra class on the root element. */
  className?: string;
}

// Full-width closing marks carry their own space: after them the dot has no room before it.
const WIDE_END = /[）」』】〉》、，。：；！？]$/;

/** The text a part ends with, when it is plain text. */
function endText(n: React.ReactNode): string {
  if (typeof n === 'string' || typeof n === 'number') return String(n);
  if (Array.isArray(n)) return endText(n[n.length - 1]);
  if (React.isValidElement<{ children?: React.ReactNode }>(n)) return endText(n.props.children);
  return '';
}

/** One line of short facts joined by a small drawn dot (no 「·」 character: copied text and screen readers get a
 *  comma): each part stays whole (the line breaks only between parts, never before a dot), and after a full-width
 *  「）」 or 「」」 the dot has no room before it. For a meta line under a title, or a phone card's line (DataTable
 *  phoneSecondary). */
export function InfoLine({ items, className }: InfoLineProps) {
  const parts = items.filter((x) => x != null && x !== false && x !== '');
  // Each separator stays inside the part before it; the line may break only at the plain space after it.
  return (
    <span className={cx('ui-infoline', className)}>
      {parts.map((p, i) => {
        const last = i === parts.length - 1;
        return (
          <React.Fragment key={i}>
            <span className="ui-infoline-part">
              {p}
              {last ? null : (
                <span className="ui-infoline-sep">
                  <SepDot tight={WIDE_END.test(endText(p))} />
                </span>
              )}
            </span>
            {last ? null : ' '}
          </React.Fragment>
        );
      })}
    </span>
  );
}

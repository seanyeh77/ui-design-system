import * as React from 'react';
import { format } from '../../format';
import { tr } from '../../i18n';
import { Icon } from '../../icons/Icon';
import { includeIcons } from '../../icons/store';
import phCaretRight from '../../icons/ph/caret-right';
import { WarnIcon } from '../../internal/glyphs';
import { cx, resizeObserver } from '../../internal/util';
import { Tooltip } from '../Tooltip/Tooltip';
import type { Row } from './types';
import type { RowGroup } from './useGroups';

includeIcons(phCaretRight);

/** A group's heading row: its name, how many rows it has, and the page's note at the right end. A button when the
 *  group folds. A name cut at the end shows whole in a Tooltip. */
export function GroupHead<R extends Row>({
  group,
  nameId,
  rowsId,
  unit,
  note,
  onToggle,
  onFocusHead,
}: {
  group: RowGroup<R>;
  nameId: string;
  /** The rows' own box, there while the group is open. */
  rowsId: string;
  unit: string;
  note: { tone: 'warning' | 'danger'; text: string } | null | undefined;
  onToggle: (head: HTMLElement | null) => void;
  /** Focused with the keyboard: it may be held at the top, under the next heading. */
  onFocusHead: (head: HTMLElement) => void;
}) {
  const name = group.name || tr('未分組');
  const ref = React.useRef<HTMLSpanElement>(null);
  const [cut, setCut] = React.useState(false);
  const [tall, setTall] = React.useState(false);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => {
      setCut(el.scrollWidth > el.clientWidth + 1);
      setTall(el.offsetHeight > 30);
    };
    check();
    const ro = resizeObserver(check);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [name]);
  const inner = (
    <>
      {group.foldable ? <Icon name="caret-right" size={16} className="ui-dt-group-caret" /> : null}
      <span ref={ref} id={nameId} className="ui-dt-group-name">
        {name}
      </span>
      <span className="ui-dt-group-n">{`${format.number(group.rows.length)} ${unit}`}</span>
      {note ? (
        <span className={cx('ui-dt-group-note', 'is-' + note.tone)}>
          <WarnIcon />
          {note.text}
        </span>
      ) : null}
    </>
  );
  return (
    <div role="row" onFocus={(e) => e.target.matches(':focus-visible') && onFocusHead(e.currentTarget)} className={cx('ui-dt-grouphead', tall && 'is-tall')}>
      <div role="cell" className="ui-dt-group-cell">
        <Tooltip label={name} wrap describe={false} disabled={!cut}>
          {group.foldable ? (
            <button
              type="button"
              className="ui-dt-group-in"
              aria-expanded={group.open}
              aria-controls={group.open ? rowsId : undefined}
              onClick={(e) => onToggle(e.currentTarget.closest('.ui-dt-grouphead'))}
            >
              {inner}
            </button>
          ) : (
            <div className="ui-dt-group-in" tabIndex={cut ? 0 : undefined}>
              {inner}
            </div>
          )}
        </Tooltip>
      </div>
    </div>
  );
}

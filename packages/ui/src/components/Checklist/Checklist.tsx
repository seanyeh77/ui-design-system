import * as React from 'react';
import { tr } from '../../i18n';
import { cx } from '../../internal/util';
import { devWarn } from '../../internal/dev';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';

/** The state of one check: waiting (not run yet), running, passed, failed, or skipped (does not count toward the
 *  total). */
export type ChecklistStatus = 'waiting' | 'running' | 'passed' | 'failed' | 'skipped';

export interface ChecklistItem {
  /** Unique id within the list. */
  id: string;
  /** The check's name, a few words: 「SSH 連線」. */
  title: string;
  /** The check's state. Update it as the run goes; the counts follow. */
  status: ChecklistStatus;
  /** One short line on the outcome: 「連線 38 ms」, 「第 12 行輸出不同」. Long output goes in the Drawer onOpen opens. */
  result?: React.ReactNode;
  /** Opens this check's full output (a Drawer with a LogView). Adds 「看原因」 on a failed row and 「看輸出」 on the
   *  others, except a waiting one. */
  onOpen?: () => void;
  /** Your own action instead of the default button. */
  action?: React.ReactNode;
}

export interface ChecklistGroup {
  /** Unique id within the list. */
  id: string;
  /** The group's name: 「環境」. */
  title: string;
  /** The checks of this group, in order. */
  items: ChecklistItem[];
}

export interface ChecklistProps {
  /** The groups of checks, in order. One group with a title is fine; every check belongs to one. */
  groups: ChecklistGroup[];
  /** Accessible name of the whole list, e.g. 「提交前檢查」. Default 「檢查項目」. */
  label?: string;
  /** Heading level of the group names. Default 3. */
  headingLevel?: 2 | 3 | 4;
  /** Your words for the states. Default 等待中, 執行中, 通過, 失敗, 已略過. */
  statusLabels?: Partial<Record<ChecklistStatus, string>>;
  /** The overall count and bar above the groups. Default true; false when the page already shows the total. */
  summary?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

const BADGE: Record<ChecklistStatus, { status: 'draft' | 'doing' | 'done' | 'fail' | 'closed'; text: string }> = {
  waiting: { status: 'draft', text: '等待中' },
  running: { status: 'doing', text: '執行中' },
  passed: { status: 'done', text: '通過' },
  failed: { status: 'fail', text: '失敗' },
  skipped: { status: 'closed', text: '已略過' },
};

interface Tally {
  passed: number;
  failed: number;
  total: number;
  marks: ChecklistStatus[];
}
function tally(items: ChecklistItem[]): Tally {
  const marks = items.map((i) => i.status).filter((s) => s !== 'skipped');
  return { passed: marks.filter((s) => s === 'passed').length, failed: marks.filter((s) => s === 'failed').length, total: marks.length, marks };
}

/** 「6 / 9 通過」, then 「，1 失敗」 in the danger colour when any failed. */
function Count({ t, big }: { t: Tally; big?: boolean }) {
  return (
    <span className={cx('ui-checklist-count', big && 'is-big')}>
      <span className="ui-checklist-n">{tr('{passed} / {total} 通過', { passed: t.passed, total: t.total })}</span>
      {t.failed ? <span className="ui-checklist-bad">{tr('，{n} 失敗', { n: t.failed })}</span> : null}
    </span>
  );
}

/** One segment per check, coloured by its state; the count beside it says the same in words. */
function Segments({ t }: { t: Tally }) {
  if (!t.total) return null;
  return (
    <span className="ui-checklist-bar" aria-hidden="true">
      {t.marks.map((s, i) => (
        <span key={i} className={'is-' + s} />
      ))}
    </span>
  );
}

/** Checks to get through, grouped under headings: each row a status Badge, a name, a one-line result and an action
 *  that opens the full output in a Drawer; a pass count and a segmented bar per group and for the whole list, updating
 *  as the checks run. A process in order uses Stepper; many results to compare use DataTable. */
export function Checklist({ groups, label, headingLevel = 3, statusLabels, summary = true, className }: ChecklistProps) {
  const H = `h${headingLevel}` as 'h3';
  const uid = React.useId();
  const word = (s: ChecklistStatus) => statusLabels?.[s] ?? tr(BADGE[s].text);
  const all = tally(groups.flatMap((g) => g.items));
  devWarn(groups.length === 0, 'Checklist', 'groups is empty, so nothing is shown. Pass at least one group with its items.');
  return (
    <div className={cx('ui-checklist', className)} role="group" aria-label={label || tr('檢查項目')}>
      {summary ? (
        <div className="ui-checklist-sum">
          <span role="status">
            <Count t={all} big />
          </span>
          <Segments t={all} />
        </div>
      ) : null}
      {groups.map((g) => {
        const t = tally(g.items);
        const hid = `${uid}-${g.id}`;
        return (
          <section key={g.id} className="ui-checklist-group" aria-labelledby={hid}>
            <div className="ui-checklist-head">
              <H className="ui-checklist-title" id={hid}>
                {g.title}
              </H>
              <Count t={t} />
            </div>
            <Segments t={t} />
            <ul className="ui-checklist-rows">
              {g.items.map((it) => (
                <li key={it.id} className={cx('ui-checklist-row', 'is-' + it.status)}>
                  <Badge status={BADGE[it.status].status}>{word(it.status)}</Badge>
                  <span className="ui-checklist-main">
                    <span className="ui-checklist-name">{it.title}</span>
                    {it.result != null && it.result !== '' ? <span className="ui-checklist-result">{it.result}</span> : null}
                  </span>
                  <span className="ui-checklist-action">
                    {it.action ??
                      (it.onOpen && it.status !== 'waiting' ? (
                        <Button
                          variant="quiet"
                          onClick={it.onOpen}
                          aria-label={(it.status === 'failed' ? tr('看原因') : tr('看輸出')) + tr('：{name}', { name: it.title })}
                        >
                          {it.status === 'failed' ? tr('看原因') : tr('看輸出')}
                        </Button>
                      ) : null)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

import * as React from 'react';
import { tr } from '../../i18n';
import { cx } from '../../internal/util';
import { devWarn } from '../../internal/dev';
import { Badge, type BadgeTone } from '../Badge/Badge';
import { Button } from '../Button/Button';

/** The state of one check: waiting (not run yet), running, passed, failed, error (the check itself broke, so it
 *  neither passed nor failed: counted in the total and written beside it), or skipped (not in the total; its number
 *  is written after it). */
export type ChecklistStatus = 'waiting' | 'running' | 'passed' | 'failed' | 'error' | 'skipped';

export interface ChecklistItem {
  /** Unique id within the list. */
  id: string;
  /** The check's name, a few words: 「SSH 連線」. */
  title: string;
  /** The check's state. Update it as the run goes; the counts follow. */
  status: ChecklistStatus;
  /** This check's own words for its state: 「通過（舊版）」. `status` still decides how it counts. Default: the state's
   *  word (see statusLabels). */
  statusText?: string;
  /** The Badge's tone when it differs from the state's: 'warning' for 「最近一次未通過」 on a passed check. */
  tone?: BadgeTone;
  /** One short line on the outcome: 「連線 38 ms」, 「第 12 行輸出不同」. Long output goes in the Drawer onOpen opens. */
  result?: React.ReactNode;
  /** Opens this check's full output (a Drawer with a LogView). Adds 「看原因」 on a failed or error row and 「看輸出」 on the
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
  /** Your words for the states. Default 等待中, 執行中, 通過, 失敗, 檢查出錯, 已略過. */
  statusLabels?: Partial<Record<ChecklistStatus, string>>;
  /** The overall count and bar above the groups. Default true; false when the page already shows the total. */
  summary?: boolean;
  /** Without its own cards, for a Checklist inside a Card, Section or Drawer: the groups are 24 px apart. Default false. */
  bare?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

const BADGE: Record<ChecklistStatus, { status?: 'draft' | 'doing' | 'done' | 'fail' | 'closed'; tone?: BadgeTone; text: string }> = {
  waiting: { status: 'draft', text: '等待中' },
  running: { status: 'doing', text: '執行中' },
  passed: { status: 'done', text: '通過' },
  failed: { status: 'fail', text: '失敗' },
  error: { tone: 'warning', text: '檢查出錯' },
  skipped: { status: 'closed', text: '已略過' },
};

interface Tally {
  passed: number;
  failed: number;
  /** The error checks by their words, in order: 「評測系統錯誤」 → 1. */
  errors: Map<string, number>;
  /** Checks left out of the total. */
  skipped: number;
  total: number;
  marks: ChecklistStatus[];
}
function tally(items: ChecklistItem[], wordOf: (i: ChecklistItem) => string): Tally {
  const errors = new Map<string, number>();
  for (const i of items) if (i.status === 'error') errors.set(wordOf(i), (errors.get(wordOf(i)) ?? 0) + 1);
  const marks = items.map((i) => i.status).filter((s) => s !== 'skipped');
  return {
    passed: marks.filter((s) => s === 'passed').length,
    failed: marks.filter((s) => s === 'failed').length,
    errors,
    skipped: items.length - marks.length,
    total: marks.length,
    marks,
  };
}

/** 「6 / 9 通過」, then 「，1 失敗」 in the danger colour when any failed, 「，1 檢查出錯」 in the warning colour
 *  and 「，2 已略過」. Only skipped checks: 「已略過」 instead of 「0 / 0 通過」. */
function Count({ t, skippedWord, big }: { t: Tally; skippedWord: string; big?: boolean }) {
  if (!t.total && t.skipped)
    return (
      <span className={cx('ui-checklist-count', big && 'is-big')}>
        <span>{skippedWord}</span>
      </span>
    );
  return (
    <span className={cx('ui-checklist-count', big && 'is-big')}>
      <span className="ui-checklist-n">{tr('{passed} / {total} 通過', { passed: t.passed, total: t.total })}</span>
      {t.failed ? <span className="ui-checklist-bad">{tr('，{n} 失敗', { n: t.failed })}</span> : null}
      {[...t.errors].map(([text, n]) => (
        <span key={text} className="ui-checklist-warn">
          {tr('，{n} {text}', { n, text })}
        </span>
      ))}
      {t.skipped ? <span className="ui-checklist-skipped">{tr('，{n} {text}', { n: t.skipped, text: skippedWord })}</span> : null}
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
export function Checklist({ groups, label, headingLevel = 3, statusLabels, summary = true, bare, className }: ChecklistProps) {
  const H = `h${headingLevel}` as 'h3';
  const uid = React.useId();
  const word = (s: ChecklistStatus) => statusLabels?.[s] ?? tr(BADGE[s].text);
  const wordOf = (it: ChecklistItem) => it.statusText ?? word(it.status);
  const all = tally(
    groups.flatMap((g) => g.items),
    wordOf,
  );
  devWarn(groups.length === 0, 'Checklist', 'groups is empty, so nothing is shown. Pass at least one group with its items.');
  return (
    <div className={cx('ui-checklist', bare && 'is-bare', className)} role="group" aria-label={label || tr('檢查項目')}>
      {summary ? (
        <div className="ui-checklist-sum">
          <span role="status">
            <Count t={all} skippedWord={word('skipped')} big />
          </span>
          <Segments t={all} />
        </div>
      ) : null}
      {groups.map((g) => {
        const t = tally(g.items, wordOf);
        const hid = `${uid}-${g.id}`;
        return (
          <section key={g.id} className="ui-checklist-group" aria-labelledby={hid}>
            <div className="ui-checklist-head">
              <H className="ui-checklist-title" id={hid}>
                {g.title}
              </H>
              <Count t={t} skippedWord={word('skipped')} />
            </div>
            <Segments t={t} />
            <ul className="ui-checklist-rows">
              {g.items.map((it) => {
                const why = it.status === 'failed' || it.status === 'error';
                const tone = it.tone ?? BADGE[it.status].tone;
                return (
                  <li key={it.id} className={cx('ui-checklist-row', 'is-' + it.status)}>
                    {/* With a tone of its own the mark's shape follows the tone too. */}
                    {tone ? <Badge tone={tone}>{wordOf(it)}</Badge> : <Badge status={BADGE[it.status].status ?? 'draft'}>{wordOf(it)}</Badge>}
                    <span className="ui-checklist-main">
                      <span className="ui-checklist-name">{it.title}</span>
                      {it.result != null && it.result !== '' ? <span className="ui-checklist-result">{it.result}</span> : null}
                    </span>
                    <span className="ui-checklist-action">
                      {it.action ??
                        (it.onOpen && it.status !== 'waiting' ? (
                          <Button variant="quiet" onClick={it.onOpen} aria-label={(why ? tr('看原因') : tr('看輸出')) + tr('：{name}', { name: it.title })}>
                            {why ? tr('看原因') : tr('看輸出')}
                          </Button>
                        ) : null)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

import * as React from 'react';
import { tr } from '../../i18n';
import { cx } from '../../internal/util';
import { devWarn } from '../../internal/dev';
import { CHECK, Icon } from '../../icons/Icon';
import { includeIcons } from '../../icons/store';
import phLock from '../../icons/ph/lock';

includeIcons(phLock);

/** done: finished; current: the step to do now; todo: not started; skipped: does not apply to this person (不適用);
 *  locked: cannot start yet (未解鎖). */
export type StepStatus = 'done' | 'current' | 'todo' | 'skipped' | 'locked';

export interface StepperStep {
  /** Unique id: value names the current step by it. */
  id: string;
  /** The step's name, a few words: 「提交程式」. */
  title: string;
  /** One sentence on what to do in this step, shown for the current step: 「上傳程式，系統會編譯並跑小測資。」 */
  description?: string;
  /** The current step's action, usually one primary Button. Shown only while the step is current. */
  action?: React.ReactNode;
  /** The step's state. Default: from value, done before it, current at it, todo after it. Give 'skipped' or 'locked'
   *  (or any other) to override. */
  status?: StepStatus;
}

export interface StepperProps {
  /** The steps, in order. */
  steps: StepperStep[];
  /** The id of the current step; the steps before it are done and those after it not started. */
  value?: string;
  /** Accessible name of the steps, e.g. 「關卡進度」. Default 「進度」. */
  label?: string;
  /** 'horizontal' (default): one line of numbered markers and titles, the current step written out under it; under
   *  560 px of its own width it becomes the vertical list. 'vertical': always the vertical list. */
  orientation?: 'horizontal' | 'vertical';
  /** For a wizard whose page already shows the current step's title and buttons (AuthLayout does this): 「第 3 步，共 6
   *  步」 over one line of steps, without the current step written out; when the titles do not fit on one line, only the
   *  numbered markers. A step's description and action are not shown. Not used with orientation 'vertical'. */
  compact?: boolean;
  /** Your words for the states. Default 完成, 目前, 未開始, 不適用, 未解鎖. */
  statusLabels?: Partial<Record<StepStatus, string>>;
  /** Extra class on the root element. */
  className?: string;
}

const WORDS: Record<StepStatus, string> = { done: '完成', current: '目前', todo: '未開始', skipped: '不適用', locked: '未解鎖' };

const useIsoLayoutEffect = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect;

/** The width a Stepper's steps need on one line with their titles. */
export function stepsWidth(stepper: HTMLElement): number {
  const list = stepper.querySelector<HTMLElement>('.ui-stepper-list');
  if (!list) return 0;
  const dots = stepper.hasAttribute('data-dots');
  stepper.removeAttribute('data-dots');
  list.style.width = 'max-content';
  const w = list.getBoundingClientRect().width;
  list.style.width = '';
  stepper.toggleAttribute('data-dots', dots);
  return Math.ceil(w);
}

/** A process in order, every step in view (not an Accordion): which steps are done, which one is now with its sentence
 *  and action, and what comes next. One line across the page, a vertical list when narrow. */
export function Stepper({ steps, value, label, orientation = 'horizontal', compact: compactProp, statusLabels, className }: StepperProps) {
  const at = value == null ? -1 : steps.findIndex((s) => s.id === value);
  devWarn(value != null && at < 0, 'Stepper', `value "${String(value)}" is not the id of a step; no step is current. Pass one of the steps' ids.`);
  const status = steps.map((s, i): StepStatus => s.status ?? (at < 0 ? 'todo' : i < at ? 'done' : i === at ? 'current' : 'todo'));
  const word = (s: StepStatus) => statusLabels?.[s] ?? tr(WORDS[s]);
  const cur = status.indexOf('current');
  const now = cur >= 0 ? steps[cur] : null;
  const compact = !!compactProp && orientation !== 'vertical';
  const root = React.useRef<HTMLElement>(null);
  // data-dots is set on the element, not through state: it follows the width before the paint, and React leaves an
  // attribute it does not render alone. After every render, since the titles may have changed.
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    if (!compact) {
      el.removeAttribute('data-dots');
      return;
    }
    const fit = () => el.toggleAttribute('data-dots', stepsWidth(el) > el.clientWidth);
    fit();
    let live = true;
    document.fonts?.ready.then(() => live && fit());
    if (typeof ResizeObserver === 'undefined') return () => void (live = false);
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => {
      live = false;
      ro.disconnect();
    };
  });
  return (
    <nav
      ref={root}
      className={cx('ui-stepper', orientation === 'vertical' && 'is-vertical', compact && 'is-compact', className)}
      aria-label={label || tr('進度')}
    >
      <div className="ui-stepper-in">
        {compact && now ? <div className="ui-stepper-count">{tr('第 {a} 步，共 {b} 步', { a: cur + 1, b: steps.length })}</div> : null}
        <ol className="ui-stepper-list">
          {steps.map((s, i) => {
            const st = status[i];
            return (
              <li key={s.id} className={cx('ui-stepper-step', 'is-' + st)} aria-current={st === 'current' ? 'step' : undefined}>
                <span className="ui-stepper-mark" aria-hidden="true">
                  {st === 'done' ? (
                    <Icon d={CHECK} size={16} />
                  ) : st === 'locked' ? (
                    <Icon name="lock" size={14} />
                  ) : (
                    <span className="ui-stepper-num">{i + 1}</span>
                  )}
                </span>
                <span className="ui-stepper-title">
                  <span className="ui-visually-hidden">{tr('第 {n} 步，', { n: i + 1 })}</span>
                  {s.title}
                </span>
                {/* The state in words: on the vertical list; in the line, read out only (the marker shows it). */}
                <span className="ui-stepper-word">
                  <span className="ui-stepper-sep">{tr('，')}</span>
                  {word(st)}
                </span>
                {st === 'current' && !compact && (s.description || s.action) ? (
                  <span className="ui-stepper-detail">
                    {s.description ? <span className="ui-stepper-desc">{s.description}</span> : null}
                    {s.action ? <span className="ui-stepper-action">{s.action}</span> : null}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
        {now && !compact ? (
          // The current step written out under the line (hidden on the vertical list, which shows it in place).
          <div className="ui-stepper-now">
            <span className="ui-stepper-nowtitle">{tr('第 {n} 步，{title}', { n: cur + 1, title: now.title })}</span>
            {now.description ? <span className="ui-stepper-desc">{now.description}</span> : null}
            {now.action ? <span className="ui-stepper-action">{now.action}</span> : null}
          </div>
        ) : null}
      </div>
    </nav>
  );
}

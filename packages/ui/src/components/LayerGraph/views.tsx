import * as React from 'react';
import { Badge } from '../Badge/Badge';
import { tr } from '../../i18n';
import { format } from '../../format';
import { cx, monoNums } from '../../internal/util';
import { Icon } from '../../icons/Icon';
import { includeIcons } from '../../icons/store';
import phLock from '../../icons/ph/lock';
import phArrowRight from '../../icons/ph/arrow-right';
import { byId, edgeId, isRule, sizeOf, type Rows } from './grid';
import type { PlacedLabel } from './labels';
import type { GraphLayout } from './layout';
import { byCount, labelPieces, withNum } from './text';
import type { LayerGraphEdge, LayerGraphNode, LayerGraphProps, LayerGraphStatus } from './types';

includeIcons(phLock, phArrowRight);

// What the reader sees of the graph: the boxes and lines of the diagram, the shared items under it, the list and the
// timeline. All draw one GraphModel, worked out by LayerGraph.

export interface GraphModel {
  /** The props, old names folded in (resolveProps). */
  p: LayerGraphProps;
  /** The selected box or shared item, and the selected line. */
  sel: string | null;
  selEdge: LayerGraphEdge | null;
  /** The selected shared item. */
  selShared: string | null;
  /** How often each item uses each shared item: uses[shared][item]. */
  uses: Record<string, Record<string, number>>;
  /** A box or a line is selected: everything unrelated is dimmed. */
  focus: boolean;
  near: (id: string) => boolean;
  related: (e: LayerGraphEdge) => boolean;
  /** A click on a box or a line; undefined where they cannot be selected. */
  pick?: (id: string) => void;
  choose?: (e: LayerGraphEdge) => void;
  nameOf: (id: string) => string;
  countText: (e: LayerGraphEdge) => string;
  /** The word for an inferred or declared line. */
  kindWord: (e: LayerGraphEdge) => string;
}

const STATUS_OF: Record<LayerGraphStatus, { badge: 'draft' | 'doing' | 'done' | 'fail' | 'closed' | null; text: string }> = {
  waiting: { badge: 'draft', text: '等待中' },
  running: { badge: 'doing', text: '執行中' },
  passed: { badge: 'done', text: '通過' },
  failed: { badge: 'fail', text: '失敗' },
  skipped: { badge: 'closed', text: '已略過' },
  locked: { badge: null, text: '未解鎖' },
};
/** The box's state; undefined for one that is not a known state. */
const statusOf = (n: LayerGraphNode) => (n.status && STATUS_OF[n.status] ? n.status : undefined);
/** The state's name: statusLabels, else 等待中, 執行中, 通過, 失敗, 已略過. */
const statusWord = (p: LayerGraphProps, s: LayerGraphStatus) => p.statusLabels?.[s] ?? tr(STATUS_OF[s].text);

/** A state's mark: the Badge's, or a lock for locked (Badge has no lock), the same size and colour as Badge's. */
function StatusMark({ status }: { status: LayerGraphStatus }) {
  const b = STATUS_OF[status].badge;
  return b ? (
    <Badge status={b} className="ui-lg-mark" />
  ) : (
    <span className="ui-badge is-neutral ui-lg-mark">
      <Icon name="lock" size={15} className="ui-badge-mark" />
    </span>
  );
}

/** The state in words under a box's name, and how far a running step is. */
function StateRows({ p, n }: { p: LayerGraphProps; n: LayerGraphNode }) {
  const st = statusOf(n);
  if (!st) return null;
  return (
    <>
      <span className="ui-lg-state">
        {statusWord(p, st)}
        {n.statusText ? tr('，') + n.statusText : null}
      </span>
      {st === 'running' && n.progress != null ? (
        <span className="ui-lg-track is-progress" aria-hidden="true">
          <span style={{ width: Math.round(Math.max(0, Math.min(1, n.progress)) * 100) + '%' }} />
        </span>
      ) : null}
    </>
  );
}

/** T: a short tag beside the name; the name is cut first (flex: none here, min-width: 0 on the name). */
function Tag({ n }: { n: LayerGraphNode }) {
  return n.tag ? (
    <span className={cx('ui-lg-tag', n.tagTone === 'warning' && 'is-warning')}>
      {n.tagTone === 'warning' ? <Icon name="lock" size={12} /> : null}
      {n.tag}
    </span>
  ) : null;
}

/** 「91 個項目」, the number in the mono font. */
const sizeText = (p: LayerGraphProps, n: number) =>
  monoNums(
    withNum(p.labels?.size, n, () => byCount(n, '1 個項目', '{n} 個項目')),
    [format.number(n)],
  );
const externalText = (p: LayerGraphProps) => p.labels?.external ?? tr('外部');

/** A name that may wrap after `_`, `/`, `.` and `-` (an id like slurm_multinode_bench), and anywhere as a last resort. */
function breakable(text: string): React.ReactNode[] {
  return text.split(/(?<=[_/.-])/).flatMap((part, i) => (i ? [<wbr key={i} />, part] : [part]));
}

export function labelParts(text: string): React.ReactNode[] {
  return labelPieces(text).map((p, i) =>
    p.mono ? (
      <span key={i} className="ui-lg-code">
        {p.text}
      </span>
    ) : (
      p.text
    ),
  );
}

/** A box reached with the keyboard while partly scrolled out of the diagram's frame (phones): scroll it fully into view,
 *  with its focus outline (scroll-margin in styles.css). The browser scrolls only boxes that are wholly out of view. */
function showWhole(e: React.FocusEvent<HTMLElement>) {
  if (e.currentTarget.matches(':focus-visible')) e.currentTarget.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
}

/** The boxes of the diagram, each at its place. */
export function Boxes({ m, rows, boxes }: { m: GraphModel; rows: Rows; boxes: GraphLayout['boxes'] }) {
  const { p, sel, selShared, pick } = m;
  const maxSize = Math.max(1, ...rows.main.map((n) => sizeOf(n) || 0));
  return rows.main.map((n) => {
    const { x, y, w } = boxes[n.id];
    const on = n.id === sel;
    const size = sizeOf(n);
    const used = selShared ? m.uses[selShared]?.[n.id] : undefined;
    const st = statusOf(n);
    return (
      <button
        key={n.id}
        type="button"
        className={cx(
          'ui-lg-node',
          n.external && 'is-external',
          on && 'is-selected',
          !m.near(n.id) && 'is-dim',
          st && 'has-status is-' + st,
          rows.wrapped.has(n) && 'is-wrap',
        )}
        onFocus={showWhole}
        style={{ left: x, top: y, width: w, height: rows.height }}
        aria-pressed={pick ? on : undefined}
        onClick={pick ? () => pick(n.id) : undefined}
      >
        <span className="ui-lg-head">
          {st ? <StatusMark status={st} /> : null}
          <span className={cx('ui-lg-name', n.code && 'is-code')}>{p.nameLines === 2 ? breakable(n.name || n.id) : n.name || n.id}</span>
          {rows.tagLine ? null : <Tag n={n} />}
          {used ? <span className="ui-lg-use">{monoNums((p.labels?.use ?? tr('使用 {n} 次')).replace('{n}', '\u0001'), [used])}</span> : null}
        </span>
        {rows.tagLine ? <Tag n={n} /> : null}
        {n.external ? <span className="ui-lg-ext">{externalText(p)}</span> : null}
        {size != null ? (
          <span className="ui-lg-size">
            <span className="ui-lg-track" aria-hidden="true">
              <span style={{ width: Math.round((size / maxSize) * 100) + '%' }} />
            </span>
            <span className="ui-lg-count">{sizeText(p, size)}</span>
          </span>
        ) : null}
        <StateRows p={p} n={n} />
      </button>
    );
  });
}

export interface LineElements {
  /** The lines and their arrowheads. */
  paths: React.ReactNode[];
  /** The paths over the lines that take the pointer and the keyboard. */
  hits: React.ReactNode[];
  /** The labels and the numbers of the ones without a spot. */
  labels: React.ReactNode[];
}

/** The lines of the diagram with their labels. Elements rather than a component: LayerGraph keeps them with the layout
 *  they were drawn from. */
export function drawLines(m: GraphModel, layout: GraphLayout, edges: LayerGraphEdge[], markText: (e: LayerGraphEdge) => string, peek: boolean): LineElements {
  const { selEdge, related, focus, choose } = m;
  const maxCount = Math.max(1, ...edges.map((e) => e.count || 0));
  const dimmed = (e: LayerGraphEdge) => focus && !related(e);
  const paths: React.ReactNode[] = [];
  const hits: React.ReactNode[] = [];
  layout.lines.forEach(({ edge: e, d, arrow }, idx) => {
    const r = related(e);
    const dim = dimmed(e);
    const picked = e === selEdge;
    // Hover on a selectable line: darker and 2 px thicker (CSS, from --lg-w).
    const w = (isRule(e) ? 1.5 : 1.5 + 5.5 * ((e.count || 0) / maxCount)) + (picked ? 1.5 : 0);
    paths.push(
      <path
        key={'p' + idx}
        className={cx('ui-lg-edge', e.declared ? 'is-declared' : e.inferred && 'is-inferred', r && 'is-related', dim && 'is-dim')}
        data-hl={edgeId(e)}
        d={d}
        strokeWidth={w}
        style={{ '--lg-w': w } as React.CSSProperties}
      />,
      <path key={'a' + idx} className={cx('ui-lg-arrow', r && 'is-related', dim && 'is-dim')} d={arrow} />,
    );
    if (!choose && peek) {
      // edgeLabels 'hover' without selectable lines: an invisible path that only shows the label while hovered.
      hits.push(<path key={'h' + idx} className="ui-lg-hit is-peek" d={d} data-hover={edgeId(e)} />);
    }
    if (choose) {
      // An invisible 12 px path over the line: the click and keyboard target.
      hits.push(
        <path
          key={'h' + idx}
          className="ui-lg-hit"
          data-edge={edgeId(e)}
          d={d}
          role="button"
          tabIndex={0}
          aria-label={tr('{from} 到 {to}，{what}', {
            from: m.nameOf(e.from),
            to: m.nameOf(e.to),
            what: markText(e).replace(/`/g, ''),
          })}
          aria-pressed={picked}
          onClick={(ev) => {
            ev.stopPropagation();
            choose(e);
          }}
          data-hover={edgeId(e)}
          onKeyDown={(ev) => {
            if (ev.key === 'Enter' || ev.key === ' ') {
              ev.preventDefault();
              choose(e);
            } else if (ev.key === 'Escape' && picked) m.p.onSelectEdge?.(null);
          }}
        />,
      );
    }
  });
  const label = ({ idx, edge: e, lines, x, y, num }: PlacedLabel) => (
    // With onSelectEdge the label selects its edge too (a mouse and touch target; keyboard uses the line itself).
    <span
      key={'l' + idx}
      // The line's own button carries this text; read once, not again beside it.
      aria-hidden={choose ? true : undefined}
      className={cx(
        'ui-lg-label',
        // Over a line (no clear spot): a solid ground, so the line stops at the label instead of showing between letters.
        num > 0 && 'is-over',
        num > 0 && 'is-numbered',
        num > 0 && e === selEdge && 'is-shown',
        choose && 'is-clickable',
        related(e) && 'is-related',
        dimmed(e) && 'is-dim',
        // edgeLabels 'hover': hidden until its line is hovered (is-hl), focused or selected; the room stays reserved.
        peek && !related(e) && e !== selEdge && 'is-quiet',
      )}
      data-hl={edgeId(e)}
      style={{ left: x, top: y }}
      onClick={
        choose
          ? (ev) => {
              ev.stopPropagation();
              choose(e);
            }
          : undefined
      }
      data-hover={choose ? edgeId(e) : undefined}
    >
      {lines.map((t, i) => (
        <React.Fragment key={i}>
          {i ? <br /> : null}
          {labelParts(t)}
        </React.Fragment>
      ))}
    </span>
  );
  const labels = [
    ...layout.labels.map(label),
    // The dots go over the lines; each also shows its line's text while hovered.
    ...layout.numbers.map(({ n, idx, edge: e, x, y }) => (
      <span
        key={'n' + idx}
        className={cx('ui-lg-num', dimmed(e) && 'is-dim', e === selEdge && 'is-on')}
        data-hl={edgeId(e)}
        style={{ left: x, top: y }}
        aria-hidden="true"
        data-hover={choose ? edgeId(e) : undefined}
      >
        {n}
      </span>
    )),
  ];
  return { paths, hits, labels };
}

/** The shared items under the diagram, each with how often it is used. */
export function SharedItems({ m }: { m: GraphModel }) {
  const { p, sel, selShared, uses, pick } = m;
  const shared = p.nodes.filter((n) => n.shared);
  if (!shared.length) return null;
  const sharedMeta = p.labels?.sharedMeta ?? tr('{a} 個項目使用，共 {b} 次');
  return (
    <div className="ui-lg-shared">
      <div className="ui-lg-shared-title">{p.labels?.shared || tr('共用項目')}</div>
      <div className="ui-lg-chips">
        {shared.map((s) => {
          const by = uses[s.id] ?? byId<number>();
          const total = Object.values(by).reduce((a, b) => a + b, 0);
          const on = s.id === sel;
          // A selected box dims the shared items it does not use; a selected shared item keeps the shared items it uses or
          // that use it.
          const dim = !!m.selEdge || (sel != null && !on && (selShared != null ? !(s.id in (uses[selShared] ?? byId())) && !(selShared in by) : !(sel in by)));
          return (
            <button
              key={s.id}
              type="button"
              className={cx('ui-lg-node', 'ui-lg-chip', on && 'is-selected', dim && 'is-dim')}
              onFocus={showWhole}
              aria-pressed={pick ? on : undefined}
              onClick={pick ? () => pick(s.id) : undefined}
            >
              <span className="ui-lg-head">
                <span className={cx('ui-lg-name', s.code && 'is-code')}>{s.name || s.id}</span>
                <Tag n={s} />
              </span>
              <span className="ui-lg-shared-meta">
                {monoNums(sharedMeta.replace('{a}', '\u0001').replace('{b}', '\u0002'), [Object.keys(by).length, total])}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ListItem(p: { on: boolean; dim: boolean; onClick?: () => void; head: React.ReactNode; rest?: React.ReactNode }) {
  return (
    <li className={cx('ui-lg-li', p.dim && 'is-dim')}>
      {p.onClick ? (
        <button type="button" className={cx('ui-lg-libtn', p.on && 'is-selected')} aria-pressed={p.on} onClick={p.onClick}>
          {p.head}
        </button>
      ) : (
        <span className="ui-lg-lihead">{p.head}</span>
      )}
      {p.rest}
    </li>
  );
}

/** The list: every box (name, size) and every line (「A → B：label」), selectable like the diagram (XC). */
export function ListView({ m, uid }: { m: GraphModel; uid: string }) {
  const { p, sel, selShared, pick, choose, countText, kindWord, nameOf } = m;
  const nodeIds = new Set(p.nodes.map((n) => n.id));
  // The list shows every edge, those into a shared item too (not drawn on the diagram): each can be selected there.
  const selListEdge = (choose && p.edges.find((e) => edgeId(e) === p.selectedEdge)) || null;
  const edgeText = (e: LayerGraphEdge) =>
    isRule(e)
      ? e.label
        ? tr('{label}（{inferred}）', { label: e.label, inferred: kindWord(e) })
        : kindWord(e)
      : e.label
        ? e.count != null
          ? tr('{label}，{count}', { label: e.label, count: countText(e) })
          : e.label
        : countText(e);
  return (
    <div className="ui-lg-list">
      <section aria-labelledby={`${uid}-ln`}>
        <h3 id={`${uid}-ln`} className="ui-lg-listtitle">
          {p.labels?.listNodes ?? tr('項目')}
        </h3>
        <ul>
          {p.nodes.map((n) => {
            const size = sizeOf(n);
            const st = statusOf(n);
            return (
              <ListItem
                key={n.id}
                on={n.id === sel}
                dim={!m.near(n.id)}
                onClick={pick ? () => pick(n.id) : undefined}
                head={
                  <>
                    {st ? <StatusMark status={st} /> : null}
                    <span className={cx('ui-lg-liname', n.code && 'ui-lg-code')}>{n.name || n.id}</span>
                    <Tag n={n} />
                    {st ? (
                      <span className="ui-lg-limeta">
                        {tr('，')}
                        {statusWord(p, st)}
                        {n.statusText ? tr('，') + n.statusText : null}
                      </span>
                    ) : null}
                  </>
                }
                rest={
                  n.external && !n.shared ? (
                    <span className="ui-lg-limeta">
                      {tr('，')}
                      {externalText(p)}
                    </span>
                  ) : size != null ? (
                    <span className="ui-lg-limeta">
                      {tr('，')}
                      {sizeText(p, size)}
                    </span>
                  ) : null
                }
              />
            );
          })}
        </ul>
      </section>
      <section aria-labelledby={`${uid}-le`}>
        <h3 id={`${uid}-le`} className="ui-lg-listtitle">
          {p.labels?.listEdges ?? tr('關係')}
        </h3>
        <ul>
          {p.edges
            .filter((e) => nodeIds.has(e.from) && nodeIds.has(e.to))
            .map((e, i) => (
              <ListItem
                key={edgeId(e) + ':' + i}
                on={e === selListEdge}
                dim={m.focus && !m.related(e) && !(selShared && e.to === selShared)}
                // Every relation, also one into a shared item: the same onSelectEdge as a line on the diagram.
                onClick={choose ? () => choose(e) : undefined}
                // The whole line is the button, so its name says what the relation is, as on the diagram: three lines
                // between the same two boxes no longer share the name 「A → B」.
                head={
                  <>
                    <span className="ui-lg-code">{nameOf(e.from)}</span> <Icon name="arrow-right" size={14} className="ui-glyph-trend" />
                    <span className="ui-visually-hidden">{tr('到')}</span> <span className="ui-lg-code">{nameOf(e.to)}</span>
                    <span className="ui-lg-limeta">
                      {tr('：')}
                      {labelParts(edgeText(e))}
                    </span>
                  </>
                }
              />
            ))}
        </ul>
      </section>
    </div>
  );
}

/** TL: the boxes layer by layer as a vertical timeline, for a narrow page. */
export function Timeline({ m, rows }: { m: GraphModel; rows: Rows }) {
  const { p, sel, pick, nameOf } = m;
  const nodeIds = new Set(p.nodes.map((n) => n.id));
  // 「需要 build、lint」: the boxes a step's lines come from, by the lines' labels; lines without one 「來自 …」.
  const needs = (id: string) => {
    const by = new Map<string, string[]>();
    for (const e of p.edges) if (e.to === id && e.from !== id && nodeIds.has(e.from)) by.set(e.label ?? '', [...(by.get(e.label ?? '') ?? []), nameOf(e.from)]);
    return [...by].map(([label, names]) =>
      label ? tr('{label} {names}', { label, names: names.join(tr('、')) }) : tr('來自 {names}', { names: names.join(tr('、')) }),
    );
  };
  return (
    <ol className="ui-lg-tl" aria-label={p.label || tr('架構圖')}>
      {rows.layers.map((l) =>
        (rows.byLayer.get(l) ?? []).map((n) => {
          const st = statusOf(n);
          const on = n.id === sel;
          const body = (
            <>
              <span className="ui-lg-tl-mark">{st ? <StatusMark status={st} /> : <span className="ui-lg-tl-dot" />}</span>
              <span className="ui-lg-tl-body">
                <span className="ui-lg-head">
                  <span className={cx('ui-lg-name', n.code && 'is-code')}>{breakable(n.name || n.id)}</span>
                  <Tag n={n} />
                </span>
                <StateRows p={p} n={n} />
                {needs(n.id).map((t) => (
                  <span key={t} className="ui-lg-tl-need">
                    {labelParts(t)}
                  </span>
                ))}
              </span>
            </>
          );
          return (
            <li key={n.id} className={cx('ui-lg-tl-item', st && 'has-status is-' + st, !m.near(n.id) && 'is-dim')}>
              {pick ? (
                <button type="button" className={cx('ui-lg-tl-btn', on && 'is-selected')} aria-pressed={on} onClick={() => pick(n.id)}>
                  {body}
                </button>
              ) : (
                <span className="ui-lg-tl-btn">{body}</span>
              )}
            </li>
          );
        }),
      )}
    </ol>
  );
}

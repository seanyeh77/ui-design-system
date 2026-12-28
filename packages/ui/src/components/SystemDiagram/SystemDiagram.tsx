import * as React from 'react';
import { tr } from '../../i18n';
import { DEV, devWarn } from '../../internal/dev';
import { WarnIcon } from '../../internal/glyphs';
import { cx, useCut, watchSize } from '../../internal/util';
import { heatRange, noData, zoneText } from '../../internal/zone';
import { Menu } from '../Menu/Menu';
import { Tooltip } from '../Tooltip/Tooltip';
import type { Zone } from '../ZoneMap/ZoneMap';
import { boxes, loopPipes, unitRow, type Box } from './geometry';

export interface SystemUnit {
  /** Unique id among the units, loops and zones: value and onChange use it. */
  id: string;
  /** 「冰水主機 1」. */
  name: string;
  /** What it is, under the name: 「離心式」. */
  kind?: string;
  /** `warning` or `danger`: a 4 px border in that color and a line with the warning icon and the state. Default normal. */
  tone?: 'normal' | 'warning' | 'danger';
  /** The state in words, shown with a tone. Default 「注意」 or 「危險」. */
  state?: string;
  /** false: there is nothing more to see, so it is not a button. Default true. */
  selectable?: boolean;
}

export interface SystemPipe {
  /** 「冷卻水送水」: in the legend and for screen readers; never written on the pipe. */
  name: string;
  /** A token name such as 'chart-2', or a color with 3:1 on the surface. Default: supply 'chart-1' above the zones and
   *  'chart-2' between equipment, return 'line-strong'. */
  color?: string;
}

export interface SystemLoop {
  /** Unique id among the units, loops and zones. */
  id: string;
  /** 「冷卻水」: the button's name. */
  name: string;
  /** The pipe that runs down, out of the row above. */
  supply: SystemPipe;
  /** The pipe that runs back up. */
  return: SystemPipe;
  /** false: there is nothing more to see, so it is not a button and has no dots. Default true. */
  selectable?: boolean;
}

export interface SystemZone extends Omit<Zone, 'area' | 'detail'> {
  /** false: there is nothing more to see, so it is not a button. Default true; a zone without data never is one. */
  selectable?: boolean;
}

export interface SystemDiagramProps {
  /** What the diagram shows, for screen readers, e.g. 「空調系統圖」. */
  label: string;
  /** The rows of equipment, from the top. One that does not fit goes into a menu at the end of its row (「另 2 台」). */
  rows: SystemUnit[][];
  /** The water between the rows: loops[0] runs between rows[0] and rows[1], the last one between the last row and the zones. */
  loops: SystemLoop[];
  /** The zones at the bottom, in order; they scroll in their own box when there are many. */
  zones: SystemZone[];
  /** The heading of the zones' box, e.g. 「風機盤管」. Default 「區域」. */
  zonesLabel?: string;
  /** Bottom of the zones' heat scale. Default: the smallest value among the zones. */
  min?: number;
  /** Top of the zones' heat scale. Default: the largest value among the zones. */
  max?: number;
  /** The selected unit's, loop's or zone's id (controlled); null for none. */
  value?: string | null;
  /** A unit, a loop or a zone was picked (click, Enter or Space): its id, and what it is. */
  onChange?: (id: string, kind: 'unit' | 'loop' | 'zone') => void;
  /** Takes the height it is given (a flex column, e.g. a Card in ConsoleLayout): the pipes grow, the zones scroll. */
  fill?: boolean;
  /** false: no legend of the pipes under the diagram. Default true. */
  legend?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

const cssColor = (c: string) => (/^[a-z][a-z0-9-]*$/.test(c) && c.includes('-') ? `var(--${c})` : c);

/** Its own size, kept while hidden; the fallback until measured (server, first render). */
function useSize(ref: React.RefObject<HTMLElement | null>, width: number, height: number) {
  const [size, setSize] = React.useState({ w: width, h: height });
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    return watchSize(el, () => {
      const [w, h] = [el.clientWidth, el.clientHeight || height];
      setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
    });
  }, [ref, height]);
  return size;
}

/** The water between two rows: the pipes are drawn, one button over all of it takes the click. */
function Loop({
  loop,
  colors,
  upper,
  lower,
  ends,
  on,
  onPick,
}: {
  loop: SystemLoop;
  colors: [string, string];
  upper: Box[];
  lower: Box[] | null;
  ends: string;
  on: boolean;
  onPick: () => void;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const { w, h } = useSize(ref, 640, 88);
  const pipes = loopPipes(w, h, upper, lower);
  const pick = loop.selectable !== false;
  const name = [loop.name, ends].join(tr('，'));
  // The return is drawn first: the supply's gap cuts it where they cross.
  const drawn = [
    { ...pipes.back, color: colors[1] },
    { ...pipes.supply, color: colors[0] },
  ];
  return (
    <div ref={ref} className={cx('ui-sd-loop', on && 'is-selected')}>
      {pick ? (
        <button type="button" className="ui-sd-hit" aria-label={name} aria-pressed={on} onClick={onPick} />
      ) : (
        <span className="ui-visually-hidden">{name}</span>
      )}
      <svg className="ui-sd-pipes" width={w} height={h} aria-hidden="true">
        {drawn.map((p, i) => (
          <g key={i} style={{ color: p.color }}>
            <path className="ui-sd-gap" d={p.d} />
            <path className="ui-sd-pipe" d={p.d} />
            <path className="ui-sd-tip" d={p.tips} />
          </g>
        ))}
        {pick ? drawn.map((p, i) => <circle key={i} className="ui-sd-dot" cx={p.dot.x} cy={p.dot.y} r={6.5} style={{ color: p.color }} />) : null}
      </svg>
    </div>
  );
}

/** A unit's or a zone's box: a button when it can be picked. Its name takes two lines; a longer one is cut and shown whole in a tooltip. */
function NameBox({
  name,
  label,
  on,
  onPick,
  children,
  ...box
}: {
  name: string;
  /** The button's name for screen readers. */
  label?: string;
  on?: boolean;
  /** Left out: not a button. */
  onPick?: () => void;
  className: string;
  style?: React.CSSProperties;
  'data-fill'?: string;
  children?: React.ReactNode;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const cut = useCut(ref, name, true);
  const inside = (
    <>
      <span ref={ref} className="ui-sd-name">
        {name}
      </span>
      {children}
    </>
  );
  return (
    <Tooltip label={name} wrap describe={false} tap={!onPick} disabled={!cut}>
      {onPick ? (
        <button type="button" {...box} aria-pressed={on} aria-label={label} onClick={onPick}>
          {inside}
        </button>
      ) : (
        <div {...box} tabIndex={cut ? 0 : undefined}>
          {inside}
        </div>
      )}
    </Tooltip>
  );
}

function UnitBox({ unit, width, on, onPick }: { unit: SystemUnit; width: number; on: boolean; onPick: () => void }) {
  const tone = unit.tone ?? 'normal';
  const state = tone === 'normal' ? undefined : (unit.state ?? (tone === 'danger' ? tr('危險') : tr('注意')));
  return (
    <NameBox
      name={unit.name}
      className={cx('ui-sd-unit', 'is-' + tone, on && 'is-selected')}
      style={{ width }}
      label={[unit.name, unit.kind, state].filter(Boolean).join(tr('，'))}
      on={on}
      onPick={unit.selectable === false ? undefined : onPick}
    >
      {unit.kind ? <span className="ui-sd-kind">{unit.kind}</span> : null}
      {state ? (
        <span className="ui-sd-state">
          <WarnIcon />
          {state}
        </span>
      ) : null}
    </NameBox>
  );
}

/** Rows of equipment joined by the water between them, down to the zones they serve. Nothing is written on the pipes:
 *  a unit, a loop or a zone is a button, and the page shows its details (usually in a Drawer). */
export function SystemDiagram({
  label,
  rows,
  loops,
  zones,
  zonesLabel,
  min: minProp,
  max: maxProp,
  value,
  onChange,
  fill = false,
  legend = true,
  className,
}: SystemDiagramProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const { w: width } = useSize(ref, 640, 0);
  const [min, max] = heatRange(zones, minProp, maxProp);
  const { fit, w } = unitRow(
    width,
    rows.map((r) => r.length),
  );
  if (DEV) {
    devWarn(
      rows.length !== loops.length,
      'SystemDiagram',
      `${rows.length} rows and ${loops.length} loops. Give one loop per row: each runs from its row to the next one, the last to the zones.`,
    );
    const ids = [...rows.flat(), ...loops, ...zones].map((x) => x.id);
    const twice = ids.find((id, i) => ids.indexOf(id) !== i);
    devWarn(twice != null, 'SystemDiagram', `the id "${twice}" is used twice. value and onChange use it, so give every unit, loop and zone its own.`);
  }
  const placed = rows.map((r) => boxes(width, Math.min(r.length, fit), w));
  const heading = zonesLabel ?? tr('區域');
  const colors = loops.map((l, i): [string, string] => [
    cssColor(l.supply.color ?? (i === loops.length - 1 ? 'chart-1' : 'chart-2')),
    cssColor(l.return.color ?? 'line-strong'),
  ]);
  const names = (r: SystemUnit[]) => r.map((u) => u.name).join(tr('、'));

  return (
    <div className={cx('ui-sd', fill && 'is-fill', className)} role="group" aria-label={label}>
      <div className="ui-sd-body" ref={ref}>
        {rows.map((row, i) => {
          const shown = row.length > fit ? row.slice(0, fit - 1) : row;
          const rest = row.slice(shown.length);
          const loop = loops[i];
          const below = rows[i + 1];
          return (
            <React.Fragment key={i}>
              <div className="ui-sd-row">
                {shown.map((u) => (
                  <UnitBox key={u.id} unit={u} width={w} on={value === u.id} onPick={() => onChange?.(u.id, 'unit')} />
                ))}
                {rest.length ? (
                  <span className={cx('ui-sd-more', rest.some((u) => u.id === value) && 'is-selected')} style={{ width: w }}>
                    <Menu
                      triggerClassName="ui-sd-unit"
                      label={tr('另 {n} 台', { n: rest.length })}
                      trigger={
                        <>
                          {rest.some((u) => u.tone && u.tone !== 'normal') ? <WarnIcon /> : null}
                          {tr('另 {n} 台', { n: rest.length })}
                        </>
                      }
                      items={rest.map((u) => ({
                        label: [u.name, u.tone && u.tone !== 'normal' ? (u.state ?? (u.tone === 'danger' ? tr('危險') : tr('注意'))) : u.kind]
                          .filter(Boolean)
                          .join(tr('，')),
                        disabled: u.selectable === false,
                        onSelect: () => onChange?.(u.id, 'unit'),
                      }))}
                    />
                  </span>
                ) : null}
              </div>
              {loop ? (
                <Loop
                  loop={loop}
                  colors={colors[i]}
                  upper={placed[i]}
                  lower={below ? placed[i + 1] : null}
                  ends={tr('{a} 到 {b}', { a: names(row), b: below ? names(below) : heading })}
                  on={value === loop.id}
                  onPick={() => onChange?.(loop.id, 'loop')}
                />
              ) : null}
            </React.Fragment>
          );
        })}
        <div className="ui-sd-zones" role="group" aria-label={heading}>
          <div className="ui-sd-zoneshead" aria-hidden="true">
            {heading}
          </div>
          <div className="ui-sd-grid">
            {zones.map((z) => {
              if (noData(z))
                return (
                  <NameBox key={z.id} name={z.name} className="ui-zone ui-sd-zone is-empty">
                    <span className="ui-sd-kind">{tr('沒有資料')}</span>
                  </NameBox>
                );
              const t = zoneText(z, min, max);
              const on = value === z.id;
              return (
                <NameBox
                  key={z.id}
                  name={z.name}
                  className={cx('ui-zone ui-sd-zone', 'is-' + t.tone, z.forecast && 'ui-forecast', on && 'is-selected')}
                  data-fill={t.fill}
                  style={{ background: t.bg, color: t.color }}
                  label={t.label}
                  on={on}
                  onPick={z.selectable === false ? undefined : () => onChange?.(z.id, 'zone')}
                >
                  <span className="ui-sd-reading">
                    <span className="ui-sd-value">
                      {t.figure}
                      {z.unit ? <span className="ui-sd-zunit">{'\u00a0' + z.unit}</span> : null}
                    </span>
                    {t.alert || z.forecast || z.state ? (
                      <span className="ui-sd-state">
                        {t.alert ? <WarnIcon /> : null}
                        {t.state}
                      </span>
                    ) : null}
                  </span>
                </NameBox>
              );
            })}
          </div>
        </div>
      </div>
      {legend ? (
        <ul className="ui-sd-legend">
          {loops.flatMap((l, i) =>
            [l.supply, l.return].map((p, j) => (
              <li key={l.id + j}>
                <span className="ui-sd-key" style={{ background: colors[i][j] }} aria-hidden="true" />
                {p.name}
              </li>
            )),
          )}
        </ul>
      ) : null}
    </div>
  );
}

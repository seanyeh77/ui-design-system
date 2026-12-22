import * as React from 'react';
import { GraphLegend } from '../Graph/Graph';
import { tr } from '../../i18n';
import { format } from '../../format';
import { cx, resizeObserver, useFontLoads } from '../../internal/util';
import { ScrollHint, useScrollHint } from '../../internal/scrollHint';
import { devWarn } from '../../internal/dev';
import { announce } from '../../announce';
import { useStored } from '../../internal/stored';
import { includeIcons } from '../../icons/store';
import phTag from '../../icons/ph/tag';
import { HeightHandle, Toolbar } from './controls';
import { boxRows, edgeId, isRule } from './grid';
import { layoutGraph } from './layout';
import { byCount } from './text';
import type { LayerGraphEdge, LayerGraphProps } from './types';
import { Boxes, ListView, SharedItems, Timeline, drawLines, labelParts, type GraphModel } from './views';

export type { LayerGraphEdge, LayerGraphLabels, LayerGraphNode, LayerGraphProps, LayerGraphStatus } from './types';

includeIcons(phTag);

// The props each old name moved to (labels, value, onChange, storageKey): read through one object inside.
const OLD_LABELS = {
  sizeLabel: 'size',
  countLabel: 'count',
  externalLabel: 'external',
  sharedLabel: 'shared',
  sharedMeta: 'sharedMeta',
  useLabel: 'use',
  inferredLabel: 'inferred',
  inferredText: 'inferredText',
  declaredLabel: 'declared',
  declaredLegend: 'declaredLegend',
  declaredText: 'declaredText',
} as const;

/** The props with the new names folded into the ones the drawing reads: labels.* into the text props, value and
 *  onChange into selected and onSelect, storageKey into the storage names (nothing stored without one). */
function resolveProps(q: LayerGraphProps): LayerGraphProps {
  const old = (Object.keys(OLD_LABELS) as (keyof typeof OLD_LABELS)[]).filter((k) => q[k] !== undefined);
  devWarn(
    old.length > 0 || q.listLabels !== undefined,
    'LayerGraph',
    `${[...old, ...(q.listLabels ? ['listLabels'] : [])].join(', ')} moved into labels: pass labels={{ ${old.map((k) => OLD_LABELS[k] + ': …').join(', ')}${q.listLabels ? (old.length ? ', ' : '') + 'listNodes: …, listEdges: …' : ''} }}. The old props work until the next release.`,
  );
  devWarn(q.selected !== undefined || q.onSelect !== undefined, 'LayerGraph', 'selected and onSelect are renamed value and onChange; pass those instead.');
  devWarn(q.heightKey !== undefined || q.scrollKey !== undefined, 'LayerGraph', 'heightKey and scrollKey are one prop now: pass storageKey.');
  const l = q.labels ?? {};
  const key = q.storageKey ?? q.heightKey ?? q.scrollKey;
  return {
    ...q,
    selected: q.value !== undefined ? q.value : q.selected,
    onSelect: q.onChange ?? q.onSelect,
    sizeLabel: l.size ?? q.sizeLabel,
    countLabel: l.count ?? q.countLabel,
    externalLabel: l.external ?? q.externalLabel,
    sharedLabel: l.shared ?? q.sharedLabel,
    sharedMeta: l.sharedMeta ?? q.sharedMeta,
    useLabel: l.use ?? q.useLabel,
    inferredLabel: l.inferred ?? q.inferredLabel,
    inferredText: l.inferredText ?? q.inferredText,
    declaredLabel: l.declared ?? q.declaredLabel,
    declaredLegend: l.declaredLegend ?? q.declaredLegend,
    declaredText: l.declaredText ?? q.declaredText,
    listLabels: { nodes: l.listNodes ?? q.listLabels?.nodes, edges: l.listEdges ?? q.listLabels?.edges },
    heightKey: key,
    scrollKey: key,
  };
}

// Sideways scroll of each diagram, kept while the page lives: by storageKey, or by a short hash of the box ids. At most
// MEMORY diagrams, the oldest forgotten first, so a page that draws many diagrams does not keep growing it.
const scrollMemory = new Map<string, number>();
const MEMORY = 50;
function remember(key: string, x: number) {
  scrollMemory.delete(key);
  scrollMemory.set(key, x);
  if (scrollMemory.size > MEMORY) scrollMemory.delete(scrollMemory.keys().next().value as string);
}
/** A short key for a list of ids (FNV-1a, 32 bit, plus the count): the same diagram gets the same key. */
export function idsKey(ids: string[]): string {
  let h = 0x811c9dc5;
  for (const id of ids) {
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193);
    h = Math.imul(h ^ 0x7c, 0x01000193);
  }
  return ids.length + ':' + (h >>> 0).toString(36);
}

// HC: the shortest frame a dragged diagram keeps (px), and the most each gap between layers grows (px).
const MIN_FRAME = 160;
const MAX_EXTRA = 200;

// The line-label button keeps its choice in localStorage under this prefix and the diagram's key.
const LABELS_KEY = 'ui-lg-labels:';
const parseOnOff = (raw: string) => {
  if (raw !== '1' && raw !== '0') throw new Error('not a stored choice');
  return raw === '1';
};
const parseHeight = (raw: string) => {
  const v = Number(raw);
  if (!Number.isFinite(v)) throw new Error('not a stored height');
  return v;
};

/** Architecture as layers of boxes with arrows. Line width shows how often; inferred relations are dashed and labelled;
 *  shared items are listed under the diagram instead of drawn. Wider than its box: the boxes narrow (down to 120 px),
 *  then the whole diagram scales down (to 0.75 at least); past that it scrolls sideways at full width (PM, WA). */
export function LayerGraph(props: LayerGraphProps) {
  const p = resolveProps(props);
  // PM: the width of the box the diagram sits in, and the fit worked out for that width.
  const [avail, setAvail] = React.useState(0);
  // Text is measured on a canvas: until the web fonts load it gets the fallback font's widths. Each finished font load
  // works the fit, the added space and the routing out again, so the result does not depend on when the fonts arrived.
  const fontLoads = useFontLoads();
  const [fit, setFit] = React.useState<{ at: string; nw: number; col: number; scale: number; full?: boolean } | null>(null);
  const fitAt = avail + '@' + fontLoads;
  const fitted = fit && fit.at === fitAt ? fit : null;
  const NW = fitted?.nw ?? (p.nodeWidth || 200);
  // HC: the dragged height, in screen px from the drawn one: above 0 spreads the layers apart, below 0 makes a
  // shorter frame the diagram scrolls in.
  // 0 on the server and the first browser render, then the stored height (heightKey).
  const [dh, setDh] = useStored(p.resizable && p.heightKey ? 'ui-lg-height:' + p.heightKey : undefined, parseHeight, 0, (v) => String(Math.round(v)));
  // Space added between boxes, 24 px at a time (up to 5 times), while a label still has to cover a line.
  // Kept per diagram and per width: other boxes or lines, or a resized box, start again from no added space.
  const spreadKey = fitAt + '#' + p.nodes.map((n) => n.id).join('|') + '#' + p.edges.map((e) => e.from + '>' + e.to + ':' + (e.label ?? '')).join('|');
  const [spreadAt, setSpread] = React.useState({ key: '', n: 0 });
  const spread = spreadAt.key === spreadKey ? spreadAt.n : 0;
  const COL = (fitted?.col ?? 40) + spread * 24;
  const scale = fitted?.scale ?? 1;
  const all = p.nodes;
  const sel = p.selected ?? null;
  devWarn(() => all.some((n) => n.external && n.shared), 'LayerGraph', 'a node is both external and shared; it is drawn as shared. Keep one of the two.');
  const rows = boxRows(all, NW, p.nameLines);
  const { cols } = rows;
  // HC: dragged down, the extra height is shared by the gaps between layers (at most 200 px more each).
  const between = Math.max(0, rows.layers.length - 1);
  const extra = p.resizable && dh > 0 && between ? Math.min(MAX_EXTRA, dh / scale / between) : 0;
  const sharedIds = new Set(all.filter((n) => n.shared).map((n) => n.id));
  const edges = p.edges.filter((e) => !sharedIds.has(e.from) && !sharedIds.has(e.to));
  // The lines the diagram draws: both ends are boxes of it.
  const boxIds = new Set(rows.main.map((n) => n.id));
  const drawnEdges = edges.filter((e) => boxIds.has(e.from) && boxIds.has(e.to));
  // Lines that always show text: inferred and declared ones, and any line with a label (「需要」).
  const marked = (e: LayerGraphEdge) => isRule(e) || !!e.label;
  const pickEdge = p.onSelectEdge;
  // edgeLabels on the server and the first browser render, then the reader's stored choice. Remembered only with
  // storageKey: without one nothing is read or written.
  const [labelsOn, setLabelsOn] = useStored(p.scrollKey ? LABELS_KEY + p.scrollKey : undefined, parseOnOff, p.edgeLabels !== 'hover', (v) => (v ? '1' : '0'));
  const peek = !labelsOn;
  const switchLabels = () => setLabelsOn(!labelsOn);
  // The hovered line: every part of it (line, label, number) gets is-hl straight in the DOM, so a hover never renders
  // the diagram again or reruns its routing. Put back after a render (React rewrites className).
  const canvasRef = React.useRef<HTMLDivElement>(null);
  const hoverRef = React.useRef<string | null>(null);
  const paintHover = React.useCallback(() => {
    const root = canvasRef.current;
    if (!root) return;
    for (const el of root.querySelectorAll<Element>('[data-hl]')) el.classList.toggle('is-hl', el.getAttribute('data-hl') === hoverRef.current);
  }, []);
  const setHover = React.useCallback(
    (id: string | null) => {
      if (hoverRef.current === id) return;
      hoverRef.current = id;
      paintHover();
    },
    [paintHover],
  );
  React.useLayoutEffect(paintHover);
  // Wider than its box: a fade on the right while more is to the right, and a 「左右滑動」 hint until the first scroll.
  const { ref: scrollRef, more: scrollMore, overflows, scrolled, onScroll, measure: measureHint } = useScrollHint();
  const uid = React.useId().replace(/:/g, '');
  const [view, setView] = React.useState<'graph' | 'list'>('graph');
  const memKey = p.scrollKey ?? idsKey(all.map((n) => n.id));
  // Back to the same diagram: where it was scrolled to (FB).
  React.useLayoutEffect(() => {
    const el = scrollRef.current;
    const x = scrollMemory.get(memKey);
    if (el && x) el.scrollLeft = x;
  }, [memKey, view, scrollRef]);
  const onScrollKeep = () => {
    const el = scrollRef.current;
    if (el) remember(memKey, el.scrollLeft);
    onScroll();
  };
  const selEdge = (pickEdge && edges.find((e) => edgeId(e) === p.selectedEdge)) || null;
  const nodeIdsAll = new Set(all.map((n) => n.id));
  // How often each item uses each shared item (edges into a shared item are not drawn). Other shared items count too,
  // so the shared item's line and the list (which shows every edge) give the same numbers.
  const uses: Record<string, Record<string, number>> = {};
  for (const e of p.edges)
    if (sharedIds.has(e.to) && e.from !== e.to && nodeIdsAll.has(e.from)) (uses[e.to] ??= {})[e.from] = (uses[e.to]?.[e.from] ?? 0) + (e.count || 0);
  const selShared = !selEdge && sel != null && sharedIds.has(sel) ? sel : null;
  // A selected box highlights its edges; a selected edge highlights itself, and both of its boxes stay undimmed;
  // a selected shared item keeps the boxes that use it and dims every line.
  const related = (e: LayerGraphEdge) => (selEdge ? e === selEdge : !!sel && !selShared && (e.from === sel || e.to === sel));
  const focus = !!sel || !!selEdge;
  const near = (id: string) =>
    selEdge
      ? id === selEdge.from || id === selEdge.to
      : selShared
        ? id === selShared || id in (uses[selShared] ?? {})
        : !sel || id === sel || edges.some((e) => related(e) && (e.from === id || e.to === id));
  const pick = (id: string) => {
    const on = id === sel;
    if (!on && p.selectedEdge != null) pickEdge?.(null);
    p.onSelect?.(on ? null : id);
  };
  const choose = (e: LayerGraphEdge) => {
    const id = edgeId(e);
    const next = p.selectedEdge === id ? null : id;
    if (next && sel != null) p.onSelect?.(null);
    pickEdge?.(next);
  };
  const nameOf = (id: string) => all.find((n) => n.id === id)?.name || id;
  const countText = (e: LayerGraphEdge) => {
    const n = e.count ?? 0;
    return typeof p.countLabel === 'function' ? p.countLabel(n) : (p.countLabel ?? byCount(n, '1 次', '{n} 次')).replace('{n}', format.number(n));
  };
  // The label a line down gets: its own label for an inferred line, else its count (when related to the selection).
  // Two or more lines with the same label (「執行 worker」 from two boxes) cannot be told apart: each gets its source in
  // front, 「來自 src/cli，…」.
  // In a language with capitals, 「Passes data…」 after 「From x, 」 starts lower case (not an acronym like 「SHM」).
  const midSentence = (t: string) => (/^[A-Z][a-z]/.test(t) && !/^zh/i.test(format.locale()) ? t[0].toLowerCase() + t.slice(1) : t);
  // Only labels the app wrote: lines without one all show the same 「推測」, and that needs no source.
  const sameLabel = new Map<string, number>();
  for (const e of drawnEdges) if (isRule(e) && e.label) sameLabel.set(e.label, (sameLabel.get(e.label) ?? 0) + 1);
  const kindWord = (e: LayerGraphEdge) => (e.declared ? p.declaredLabel || tr('宣告') : p.inferredLabel || tr('推測'));
  const inferredText = (e: LayerGraphEdge) =>
    e.label && (sameLabel.get(e.label) ?? 0) > 1 ? tr('來自 {from}，{label}', { from: nameOf(e.from), label: midSentence(e.label) }) : e.label || kindWord(e);
  const markText = (e: LayerGraphEdge) => (marked(e) ? inferredText(e) : countText(e));
  const model: GraphModel = {
    p,
    sel,
    selEdge,
    selShared,
    uses,
    focus,
    near,
    related,
    pick: p.onSelect && pick,
    choose: pickEdge && choose,
    nameOf,
    countText,
    kindWord,
  };
  // Layout and routing, and the lines and labels drawn from them. Worked out again only when what it depends on changes
  // (boxes, lines, the fit, the added space, the dragged height, the labels' switch, the selection and the label texts),
  // never on a hover.
  const { layout, paths, labels, hits } = React.useMemo(() => {
    // The lines that get a label: marked, or related to the selection, which shows the count.
    const texts = new Map(drawnEdges.filter((e) => marked(e) || related(e)).map((e) => [e, markText(e)]));
    const layout = layoutGraph({ rows, edges: drawnEdges, texts, boxW: NW, fullW: p.nodeWidth || 200, colGap: COL, extra });
    return { layout, ...drawLines(model, layout, edges, markText, peek) };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- rows, model and the rest are made anew on every render from these
  }, [
    p.nodes,
    p.edges,
    NW,
    COL,
    rows.height,
    extra,
    labelsOn,
    sel,
    p.selectedEdge,
    pickEdge,
    p.onSelect,
    p.countLabel,
    p.inferredLabel,
    p.declaredLabel,
    p.nodeWidth,
    fontLoads,
  ]);
  const { W, H, boxes, numbers } = layout;
  // Where the boxes start, and where the selected one is: the diagram scrolls there (below).
  const firstX = Math.min(...rows.main.map((n) => boxes[n.id].x), W);
  const selBox = sel != null && boxIds.has(sel) ? boxes[sel] : null;
  const showList = p.listView !== false && view === 'list';
  // TL: under timelineBelow px of the diagram's box, a vertical timeline instead of the diagram. Measured on the root,
  // which keeps its width while the diagram is hidden.
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [rootW, setRootW] = React.useState(0);
  React.useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el || !p.timelineBelow) return;
    // 0 is hidden (a closed tab or panel): the last width stays.
    const measure = () => {
      if (el.clientWidth > 0) setRootW(el.clientWidth);
    };
    measure();
    const ro = resizeObserver(measure);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [p.timelineBelow]);
  const tl = !showList && !!p.timelineBelow && rootW > 0 && rootW < p.timelineBelow;
  // The graph hidden: the list or the timeline shows instead.
  const noGraph = showList || tl;
  // Wider than its box (phones): it starts at the boxes' left edge, not at a label written out to their left, so the
  // first boxes show whole without a scroll. With a box selected at the start, at that box. Where it was scrolled to
  // before (scrollMemory) wins.
  const started = React.useRef('');
  React.useLayoutEffect(() => {
    const el = scrollRef.current;
    // Only once the fit is final: scrolling, the boxes back at full width (WA).
    if (!el || showList || !fitted?.full || started.current === memKey) return;
    started.current = memKey;
    if (scrollMemory.get(memKey)) return;
    const x = selBox ? selBox.x + selBox.w / 2 - el.clientWidth / (2 * scale) : firstX - 16;
    el.scrollLeft = Math.max(0, x * scale);
  });
  // A box selected later: scrolled into view if it is not (nearest edge), never further.
  const selX = selBox?.x;
  const selW = selBox?.w;
  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el || showList || selX == null || selW == null) return;
    const l = selX * scale;
    const r = (selX + selW) * scale;
    if (l < el.scrollLeft) el.scrollLeft = Math.max(0, l - 16);
    else if (r > el.scrollLeft + el.clientWidth) el.scrollLeft = r - el.clientWidth + 16;
  }, [sel, selX, selW, scale, showList, scrollRef]);
  // The tag button only where there are labels to hide (inferred lines), and only on the diagram.
  const toggleShown = p.labelToggle !== false && !noGraph && p.edges.some((e) => marked(e));
  // PM: measure the box; narrow the boxes when the diagram is wider, then scale what is still too wide.
  React.useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    // 0 is hidden (a closed tab or panel): the last width stays.
    const measure = () => {
      if (el.clientWidth > 0) setAvail(el.clientWidth);
    };
    measure();
    const ro = resizeObserver(measure);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [scrollRef, showList]);
  React.useLayoutEffect(() => {
    if (!avail || showList) return;
    if (!fitted) {
      if (W <= avail + 0.5) return;
      const base = p.nodeWidth || 200;
      // The width to lose, over the columns; the space between columns goes from 40 to 24 px first.
      const lose = W - avail - (cols - 1) * (40 - 24);
      const nw = Math.max(Math.min(base, 120), Math.floor(base - Math.max(0, lose) / cols));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the width is known only after this layout is drawn
      setFit({ at: fitAt, nw, col: 24, scale: 1 });
      return;
    }
    // Scrolling anyway (WA): the boxes are back at their own width, names whole.
    if (fitted.full) return;
    // W changes after the fit: labels and the space for them widen it. The scale follows every change, so a diagram
    // that grew past its box shrinks again instead of scrolling (PM).
    const s = Math.floor((avail / W) * 1000) / 1000;
    // Smaller than 0.75: the text would be too small to read. It scrolls instead, and since it scrolls anyway the boxes
    // go back to their own width and spacing, so no name is cut (WA).
    if (W > avail + 0.5 && s < 0.75) {
      setFit({ ...fitted, nw: p.nodeWidth || 200, col: 40, scale: 1, full: true });
      return;
    }
    const want = W <= avail + 0.5 ? 1 : s;
    if (want !== fitted.scale) setFit({ ...fitted, scale: want });
  }, [avail, fitAt, showList, fitted, W, p.nodeWidth, cols]);
  // The fade and 「向右捲動」 follow the fit: a new scale changes only the canvas's transform and margins, which neither
  // its ResizeObserver nor its MutationObserver sees, so the overflow is measured again after each change.
  React.useLayoutEffect(() => {
    if (!showList) measureHint();
  }, [measureHint, showList, W, H, scale]);
  // A label still covering a line: more space between boxes, then drawn again (up to 120 px more).
  const coveredNow = layout.covered;
  React.useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- known only after the labels are placed
    if (coveredNow && spread < 5) setSpread({ key: spreadKey, n: spread + 1 });
  }, [coveredNow, spread, spreadKey]);
  // HC: the drawn height on screen with the gaps the drag added; dragged above it, the frame is shorter and scrolls.
  const drawnH = H * scale;
  const naturalH = drawnH - Math.max(0, dh);
  const frameH = p.resizable && dh < 0 ? Math.max(Math.min(MIN_FRAME, naturalH), naturalH + dh) : null;
  const dragTo = (v: number) => Math.max(Math.min(MIN_FRAME, naturalH) - naturalH, Math.min(v, between ? MAX_EXTRA * between * scale : 0));
  return (
    <div ref={rootRef} className={cx('ui-graph ui-lg', pickEdge && 'has-pick', p.className)}>
      <Toolbar
        toolbar={p.toolbar}
        toggle={toggleShown ? (p.labelToggle === 'icon' ? 'icon' : 'switch') : null}
        labelsOn={labelsOn}
        onToggle={switchLabels}
        listView={p.listView}
        view={view}
        onView={setView}
      />
      {showList ? <ListView m={model} uid={uid} /> : null}
      {tl ? <Timeline m={model} rows={rows} /> : null}
      <div className={cx('ui-lg-scroller', scrollMore && 'has-more', noGraph && 'is-hidden')}>
        <div
          className={cx('ui-lg-scroll', frameH != null && 'is-framed')}
          ref={scrollRef}
          onScroll={onScrollKeep}
          style={frameH != null ? { height: frameH } : undefined}
        >
          <div
            ref={canvasRef}
            className="ui-lg-canvas"
            style={
              scale === 1
                ? { width: W, height: H }
                : ({
                    width: W,
                    height: H,
                    transform: `scale(${scale})`,
                    transformOrigin: '0 0',
                    marginRight: W * (scale - 1),
                    marginBottom: H * (scale - 1),
                    // Touch areas grow back to 48 px on screen (styles.css).
                    '--lg-scale': scale,
                  } as React.CSSProperties)
            }
            role="group"
            aria-label={p.label || tr('架構圖')}
            // Hover on a line, its label or its number: one listener for all (see setHover), so the parts drawn by the
            // memoised routing carry only data-hover. Keyboard focus on a line shows its hidden label the same way.
            onPointerOver={(e) => setHover((e.target as Element).closest('[data-hover]')?.getAttribute('data-hover') ?? null)}
            onPointerLeave={() => setHover(null)}
            onFocus={(e) => peek && setHover((e.target as Element).closest('[data-hover]')?.getAttribute('data-hover') ?? null)}
            onBlur={() => peek && setHover(null)}
            // A click on the empty diagram clears the selected edge.
            onClick={pickEdge && p.selectedEdge != null ? () => pickEdge(null) : undefined}
          >
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
              {paths}
            </svg>
            <Boxes m={model} rows={rows} boxes={boxes} />
            {labels}
            {hits.length && !pickEdge ? (
              // Hover-only paths (edgeLabels 'hover' without onSelectEdge): nothing to read or reach by keyboard.
              <svg className="ui-lg-hits" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
                {hits}
              </svg>
            ) : hits.length ? (
              // A group, not the default image: screen readers would hide the line buttons inside an image.
              <svg className="ui-lg-hits" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="group" aria-label={tr('關係')}>
                {hits}
              </svg>
            ) : null}
          </div>
        </div>
      </div>
      {p.resizable && !noGraph ? (
        <HeightHandle
          value={Math.round(drawnH + Math.min(0, dh))}
          min={Math.round(Math.min(MIN_FRAME, drawnH))}
          max={Math.round(drawnH - Math.max(0, dh) + MAX_EXTRA * between * scale)}
          onDrag={(d) => setDh(dragTo(d))}
          onKey={(step) => setDh(dragTo(dh + step))}
          onReset={() => setDh(0)}
          start={() => dh}
          presets={[dragTo(-Infinity), 0, dragTo(Infinity)]}
          onStep={(d) => {
            const next = dragTo(d);
            setDh(next);
            announce(tr('架構圖高度 {n} px', { n: Math.round(naturalH + next) }));
          }}
        />
      ) : null}
      {noGraph ? null : <ScrollHint show={overflows} done={scrolled} />}
      {noGraph || !numbers.length ? null : (
        // NA: the text of each numbered line, in number order, under the diagram.
        <ol className="ui-lg-numlist" aria-label={tr('編號的線')}>
          {numbers.map((o) => (
            <li key={o.n} className={cx(focus && !related(o.edge) && 'is-dim')}>
              <span className="ui-lg-num is-static" aria-hidden="true">
                {o.n}
              </span>
              <span>{labelParts(o.text)}</span>
            </li>
          ))}
        </ol>
      )}
      {showList ? null : <SharedItems m={model} />}
      {noGraph || p.legend === false || (!p.legendItems && !drawnEdges.length) ? null : (
        <GraphLegend
          items={
            p.legendItems || [
              // Only kinds of line the diagram has: a diagram of inferred lines alone gets no 「次數越多線越粗」.
              ...(drawnEdges.some((e) => !isRule(e) && !(e.label && e.count == null)) ? [{ type: 'weight' as const, label: tr('次數越多線越粗') }] : []),
              ...(drawnEdges.some((e) => e.inferred && !e.declared)
                ? [{ type: 'inferred' as const, label: p.inferredLabel || tr('推測的關係'), text: p.inferredText }]
                : []),
              ...(drawnEdges.some((e) => e.declared)
                ? [{ type: 'declared' as const, label: p.declaredLegend || tr('專案宣告的關係'), text: p.declaredText }]
                : []),
            ]
          }
        />
      )}
    </div>
  );
}

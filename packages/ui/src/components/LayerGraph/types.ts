import type * as React from 'react';
import type { GraphLegendItem } from '../Graph/Graph';

export interface LayerGraphNode {
  /** Unique id: edges, value and onChange use it. */
  id: string;
  /** Shown on the box. Default: the id. */
  name?: string;
  /** The name is code (a path, a file, a module): Geist Mono. Default: the text font, for names in words (「被追蹤的程式」). */
  code?: boolean;
  /** 0 is the top layer. */
  layer?: number;
  /** How big it is (functions, files, endpoints): drawn as the size bar. */
  size?: number;
  /** Used by most others: not drawn as a layer; shown as a small box under the diagram with how often it is used.
   *  Selectable like the other boxes (same selected and onSelect): the boxes that use it show 「使用 N 次」. */
  shared?: boolean;
  /** Outside the repository (a traced program, a library): drawn above every layer with a dashed outline and
   *  「外部」 (externalLabel) under the name. Not in any layer and no size bar; its lines, selection and list entry
   *  work like any box's. */
  external?: boolean;
  /** A short tag beside the name (「可修改」「受保護」): on the same line, never cut; the name is cut first. In the list
   *  and in what a screen reader says too. Keep it to a few characters. */
  tag?: string;
  /** warning: the tag in the warning colors with a lock, for a box that must not be changed. Default neutral. */
  tagTone?: 'neutral' | 'warning';
  /** The state of a step in a run (a check, a job): a colored bar on the left, a Badge mark before the name and the
   *  state's name under it (等待中, 執行中, 通過, 失敗, 已略過). Update it as the run goes. */
  status?: LayerGraphStatus;
  /** Under the state's name while it runs, e.g. 「第 2 次，共 3 次」. */
  statusText?: string;
  /** How far a running step is, 0 to 1: a bar at the bottom of the box. */
  progress?: number;
}

/** The state of a step in a run: waiting, running, passed, failed, skipped (a step that did not run because one
 *  before it failed: its name struck through) or locked (not open yet: a lock, the name muted, not struck through). */
export type LayerGraphStatus = 'waiting' | 'running' | 'passed' | 'failed' | 'skipped' | 'locked';

export interface LayerGraphEdge {
  /** The id of the box the line starts at. */
  from: string;
  /** The id of the box the arrow points at. */
  to: string;
  /** How often: sets the line width. */
  count?: number;
  /** Inferred by a rule rather than known: dashed and labelled. */
  inferred?: boolean;
  /** Declared by the project, e.g. in a config file, rather than seen by a compiler: long-short dashes and labelled
   *  like an inferred edge, but with a basis. Wins over `inferred`. */
  declared?: boolean;
  /** The line's label; `backticks` and numbers are in Geist Mono. On any line: a solid line with a label (「需要」)
   *  shows it like an inferred one's, and its width still follows count. */
  label?: string;
  /** Names the edge for selectedEdge and onSelectEdge. Default `${from}->${to}`. */
  id?: string;
}

/** Every text LayerGraph writes, for your domain's words or another language. Pass only the ones to change. */
export interface LayerGraphLabels {
  /** Text under a box's size bar: a string with {n}, or a function of the size for words that change with the number
   *  (`(n) => n === 1 ? '1 function' : `${n} functions``). Default 「{n} 個項目」. */
  size: string | ((n: number) => string);
  /** A selected edge's count: a string with {n}, or a function of the count. Default 「{n} 次」 (English 「1 call」). */
  count: string | ((n: number) => string);
  /** Under the name of an external box, and after it in the list. Default 「repo 外」. */
  external: string;
  /** Heading of the shared items under the diagram. Default 「共用項目」. */
  shared: string;
  /** A shared item's line; {a} is how many items use it, {b} the total count. Default 「{a} 個項目使用，共 {b} 次」. */
  sharedMeta: string;
  /** On a box that uses the selected shared item; {n} is how often. Default 「使用 {n} 次」. */
  use: string;
  /** Label of inferred edges without their own, and their legend entry. Default 「推測」 (legend 「推測的關係」). */
  inferred: string;
  /** Explains inferred edges in the legend (a Term). */
  inferredText: string;
  /** The word for declared edges, after a label in the list. Default 「宣告」. */
  declared: string;
  /** The legend entry for declared edges. Default 「專案宣告的關係」. */
  declaredLegend: string;
  /** Explains declared edges in the legend (a Term), e.g. which file declares them. */
  declaredText: string;
  /** Heading of the boxes in the list view. Default 「項目」. */
  listNodes: string;
  /** Heading of the lines in the list view. Default 「關係」. */
  listEdges: string;
}

export interface LayerGraphProps {
  /** The boxes. */
  nodes: LayerGraphNode[];
  /** The lines between boxes (by id). */
  edges: LayerGraphEdge[];
  /** The selected box's id (controlled); null for none. */
  value?: string | null;
  /** A box picked (its id) or picked again (null). Selecting a box dims everything unrelated and turns its lines
   *  accent; it clears the selected edge. */
  onChange?: (id: string | null) => void;
  /** @deprecated use value. */
  selected?: string | null;
  /** @deprecated use onChange. */
  onSelect?: (id: string | null) => void;
  /** The selected edge's id (controlled, like selected). */
  selectedEdge?: string | null;
  /** Makes edges selectable: a click on a line or its label, Enter or Space. null when it is clicked again, on a click on
   *  the empty diagram or on Escape. Clears the selected box. Without it, edges cannot be clicked. */
  onSelectEdge?: (id: string | null) => void;
  /** Labels on lines at first: 'shown' (default) always; 'hover' only while the pointer is on the line or its label, the
   *  line has keyboard focus, or it is selected or belongs to the selected box. The diagram keeps the room for every
   *  label. People switch with the tag button next to 「圖／清單」; their choice is remembered (localStorage). */
  edgeLabels?: 'shown' | 'hover';
  /** The control that shows or hides line labels, shown when the diagram has labelled lines. Default (true or
   *  'switch'): a Switch with the text 「線上文字」, on while labels show. 'icon': the tag icon button with a fixed name
   *  and aria-pressed, for a tight toolbar. false: none. */
  labelToggle?: boolean | 'switch' | 'icon';
  /** Box width in px. Default 200. */
  nodeWidth?: number;
  /** Your words for the states (the look stays the state's): a course map of stages, { running: '進行中', passed:
   *  '已完成', waiting: '規劃中', skipped: '未解鎖' }. Default 等待中, 執行中, 通過, 失敗, 已略過. */
  statusLabels?: Partial<Record<LayerGraphStatus, string>>;
  /** How many lines a box's name may take: 1 (default) cuts a long name with 「…」 (whole on focus and in the list);
   *  2 wraps it onto a second line first, at `_`, `/`, `.` and `-` where it can, and every box grows to the same
   *  height. */
  nameLines?: 1 | 2;
  /** The narrow layout under this width of the diagram's box, in px: a vertical timeline of the boxes, layer by layer,
   *  each with its status and 「需要 …」 (the boxes its lines come from). Default 0: never; the diagram scales and then
   *  scrolls. */
  timelineBelow?: number;
  /** Your words for every text LayerGraph writes: { size: '{n} 個函式', count: '呼叫 {n} 次', … }. */
  labels?: Partial<LayerGraphLabels>;
  /** @deprecated use labels.size. */
  sizeLabel?: string | ((n: number) => string);
  /** @deprecated use labels.count. */
  countLabel?: string | ((n: number) => string);
  /** @deprecated use labels.external. */
  externalLabel?: string;
  /** @deprecated use labels.shared. */
  sharedLabel?: string;
  /** @deprecated use labels.sharedMeta. */
  sharedMeta?: string;
  /** @deprecated use labels.use. */
  useLabel?: string;
  /** @deprecated use labels.inferred. */
  inferredLabel?: string;
  /** @deprecated use labels.inferredText. */
  inferredText?: string;
  /** @deprecated use labels.declared. */
  declaredLabel?: string;
  /** @deprecated use labels.declaredLegend. */
  declaredLegend?: string;
  /** @deprecated use labels.declaredText. */
  declaredText?: string;
  /** false hides the legend. By default it lists only the kinds of line the diagram has. */
  legend?: boolean;
  /** Your own legend entries instead of the kinds of line the diagram has. */
  legendItems?: GraphLegendItem[];
  /** Default 「架構圖」. */
  label?: string;
  /** The 「圖／清單」 switch above the diagram; the list shows every box and line as text, also for screen readers.
   *  false hides the switch. */
  listView?: boolean;
  /** HC: a handle under the diagram to drag its height, like SplitPane's divider. Down: the layers move apart (the gaps
   *  between them grow), so lines and their labels have more room. Up past the drawn height: the diagram scrolls up and
   *  down inside a shorter frame. ↑↓ 16 px, Enter or a double-click goes back. Default false. */
  resizable?: boolean;
  /** Remembers the reader's choices in localStorage under this name: the dragged height (ui-lg-height:<name>) and the
   *  line-label switch (ui-lg-labels:<name>); it also names the diagram's sideways scroll, kept while the page lives.
   *  Without it nothing is stored. */
  storageKey?: string;
  /** @deprecated use storageKey. */
  heightKey?: string;
  /** Controls of the page on the same row as 「圖／清單」, at its left, such as the page's own 「依元件／依檔案」 Tabs,
   *  so two switches do not sit on two rows. */
  toolbar?: React.ReactNode;
  /** @deprecated use labels.listNodes and labels.listEdges. */
  listLabels?: { nodes?: string; edges?: string };
  /** @deprecated use storageKey. */
  scrollKey?: string;
  /** Extra class on the root element. */
  className?: string;
}

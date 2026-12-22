import * as React from 'react';
import { SegmentedControl } from '../SegmentedControl/SegmentedControl';
import { IconButton } from '../IconButton/IconButton';
import { Switch } from '../Switch/Switch';
import { tr } from '../../i18n';
import { cx } from '../../internal/util';
import { nextPreset, useDivider } from '../../internal/divider';
import { includeIcons } from '../../icons/store';
import phTag from '../../icons/ph/tag';
import type { LayerGraphProps } from './types';

includeIcons(phTag);

/** The row above the diagram: the page's own controls, the line-label switch and 「圖／清單」. */
export function Toolbar(p: {
  toolbar?: React.ReactNode;
  /** The line-label control; none where there is no label to hide. */
  toggle: 'switch' | 'icon' | null;
  labelsOn: boolean;
  onToggle: () => void;
  listView: LayerGraphProps['listView'];
  view: 'graph' | 'list';
  onView: (v: 'graph' | 'list') => void;
}) {
  if (p.listView === false && !p.toggle && !p.toolbar) return null;
  return (
    <div className="ui-lg-bar">
      {p.toolbar ? <div className="ui-lg-toolbar">{p.toolbar}</div> : null}
      {p.toggle === 'icon' ? (
        // TC: a tag button beside 「圖／清單」; pressed (accent-soft, filled tag) while every label shows.
        <IconButton className="ui-lg-labels-btn" icon="tag" filled={p.labelsOn} label={tr('顯示線上文字')} aria-pressed={p.labelsOn} onClick={p.onToggle} />
      ) : p.toggle ? (
        // A Switch with its text beside 「圖／清單」: on while every label shows, which reads the same on screen,
        // with no tooltip on a phone, as to a screen reader. The text is the label: a click on it switches too.
        <label className="ui-lg-labels-switch">
          <Switch checked={p.labelsOn} onChange={p.onToggle} label={tr('線上文字')} />
          <span aria-hidden="true">{tr('線上文字')}</span>
        </label>
      ) : null}
      {p.listView === false ? null : (
        // The same content shown two ways: a SegmentedControl, not Tabs.
        <SegmentedControl
          label={tr('顯示方式')}
          value={p.view}
          onChange={p.onView}
          options={[
            { value: 'graph', label: tr('圖') },
            { value: 'list', label: tr('清單') },
          ]}
        />
      )}
    </div>
  );
}

/** HC: the bar under the diagram: drag it, ↑↓ 16 px, Enter or a double-click back to the drawn height. A click without
 *  dragging (WCAG 2.5.7) steps through the shortest frame, the drawn height and the widest gaps. */
export function HeightHandle(p: {
  value: number;
  min: number;
  max: number;
  /** The change from the drawn height now (px). */
  delta: number;
  /** The change from the drawn height (px) that each click step goes to, smallest first. */
  presets: number[];
  /** Sets the change from the drawn height (px) of a click step. */
  onStep: (d: number) => void;
  /** Sets it from a drag or a key. */
  onDelta: (d: number) => void;
  onReset: () => void;
}) {
  const divider = useDivider({
    axis: 'y',
    size: () => p.delta,
    onSize: p.onDelta,
    onClick: (d) => p.onStep(nextPreset(d, p.presets)),
    onReset: p.onReset,
  });
  return (
    <div
      {...divider.props}
      className={cx('ui-lg-resize', divider.dragging && 'is-dragging')}
      aria-description={tr('拖曳或按上下方向鍵調整；按一下切換預設高度，按 Enter 還原')}
      aria-label={tr('調整架構圖高度')}
      aria-valuenow={p.value}
      aria-valuemin={p.min}
      aria-valuemax={p.max}
      aria-valuetext={tr('{n} px', { n: p.value })}
    >
      <span className="ui-lg-resize-grip" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </div>
  );
}

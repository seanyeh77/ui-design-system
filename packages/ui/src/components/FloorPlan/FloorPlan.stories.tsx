import * as React from 'react';
import * as UI from '../../index';
import { EDGES, GROUPS, SHELL, ZONES } from './sample';

export default { title: 'Data/FloorPlan', component: UI.FloorPlan };

/** L and U shapes, a hole, two pieces, a slender corridor, muted zones, groups, no data, attention, a forecast and
 *  boundaries. Click or Tab and Enter to select; wheel, drag, + − and the arrow keys zoom and pan. */
export const Plan = {
  render: function Render() {
    const [sel, setSel] = React.useState<string | null>('b');
    return (
      <UI.FloorPlan
        label="機房平面圖"
        zones={ZONES}
        groups={GROUPS}
        shell={SHELL}
        edges={EDGES}
        min={20}
        max={30}
        warn={27}
        limit={30}
        value={sel}
        onChange={setSel}
      />
    );
  },
};

/** Without boundaries, groups or the building outline. */
export const ZonesOnly = {
  render: function Render() {
    const [sel, setSel] = React.useState<string | null>(null);
    return <UI.FloorPlan label="機房平面圖" zones={ZONES} value={sel} onChange={setSel} />;
  },
};

/** Differences (forecast minus measured) with `signed`, on the diverging scale; the view is kept across remounts
 *  (`defaultView` and `onViewChange`); B's label gets room first (`labelPriority`); humidity in the tooltip. */
export const Differences = {
  render: function Render() {
    const [shown, setShown] = React.useState(true);
    const [view, setView] = React.useState<UI.FloorPlanView | undefined>(undefined);
    const diffs = [1.1, -0.2, 0.6, -1.4, 0.3, 2.1, -0.8, 0, 0.4];
    const zones: UI.FloorPlanZone[] = ZONES.map((z, i) => ({
      ...z,
      value: z.value == null ? null : diffs[i],
      signed: true,
      tone: 'normal',
      state: undefined,
      forecast: false,
      fill: z.value == null ? undefined : UI.divergeToken(diffs[i], { zero: 0.2, strong: 1.5 }),
      labelPriority: z.id === 'b' ? 1 : 0,
      tooltip: ['濕度 ' + (40 + i) + ' %'],
    }));
    return (
      <div style={{ display: 'grid', gap: 12 }}>
        <UI.Button onClick={() => setShown((v) => !v)}>{shown ? '清單' : '平面圖'}</UI.Button>
        {shown ? <UI.FloorPlan label="預測落差" zones={zones} shell={SHELL} legend={false} defaultView={view} onViewChange={setView} /> : <p>（清單檢視）</p>}
      </div>
    );
  },
};

function PickRoom() {
  const [sel, setSel] = React.useState<string | null>(null);
  // A settings page before any reading: no values, every room can be picked.
  const rooms = ZONES.map((z) => ({ ...z, value: null, tone: undefined, forecast: undefined }));
  return (
    <div style={{ maxWidth: 720 }}>
      <UI.FloorPlan
        label="選擇房間"
        zones={rooms}
        groups={GROUPS}
        shell={SHELL}
        edges={EDGES}
        borders="strong"
        selectEmpty
        value={sel}
        onChange={setSel}
        legend={false}
      />
      <p>{sel ? `已選取：${rooms.find((z) => z.id === sel)?.name}` : '點一個房間'}</p>
    </div>
  );
}
/** borders="strong" and selectEmpty: picking a room before any reading exists. */
export const PickARoom = { render: () => <PickRoom /> };

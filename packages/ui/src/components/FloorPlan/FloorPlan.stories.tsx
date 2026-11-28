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

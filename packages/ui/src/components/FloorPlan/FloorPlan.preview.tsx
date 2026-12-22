import * as React from 'react';
import * as UI from '../../index';
import { EDGES, GROUPS, SHELL, ZONES } from './sample';

export const dsCard = { group: 'Monitoring', height: 560 };

const zones = ZONES.map((z) => (z.id === 'a' ? { ...z, tooltip: ['濕度 46 %'] } : z));

export default function Preview() {
  const [sel, setSel] = React.useState<string | null>('b');
  return (
    <div style={{ padding: 20, maxWidth: 960 }}>
      <div style={{ padding: '16px 20px', borderRadius: 'var(--radius-lg)', background: 'var(--surface)', boxShadow: 'var(--shadow-card)' }}>
        <UI.FloorPlan
          label="機房平面圖"
          zones={zones}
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
      </div>
    </div>
  );
}

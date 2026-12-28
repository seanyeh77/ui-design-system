import * as React from 'react';
import * as UI from '../../index';
import { LOOPS, ROWS, ZONES } from './sample';

export const dsCard = { group: 'Monitoring', height: 620 };

export default function Preview() {
  const [sel, setSel] = React.useState<string | null>(null);
  const item = [...ROWS.flat(), ...LOOPS, ...ZONES].find((x) => x.id === sel);
  return (
    <UI.Page>
      <UI.Card title="空調系統">
        <UI.SystemDiagram label="空調系統圖" rows={ROWS} loops={LOOPS} zones={ZONES} zonesLabel="風機盤管" min={20} max={30} value={sel} onChange={setSel} />
      </UI.Card>
      <UI.Drawer open={sel != null} onOpenChange={(open) => !open && setSel(null)} title={item?.name ?? ''}>
        <UI.DetailList items={[{ label: '更新時間', value: '14:05' }]} />
      </UI.Drawer>
    </UI.Page>
  );
}

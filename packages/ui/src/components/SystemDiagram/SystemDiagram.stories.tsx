import * as React from 'react';
import * as UI from '../../index';
import { LOOPS, ROWS, ZONES, manyZones } from './sample';
import Preview from './SystemDiagram.preview';

export default { title: 'Data/SystemDiagram', component: UI.SystemDiagram };

export const Default = { render: () => <Preview /> };

/** 320 px wide with six towers: those that do not fit are in a menu; the cooling water has no details, so it is not a
 *  button and has no dots; 60 zones scroll in their own box. */
export const NarrowAndLong = {
  render: function Render() {
    const [sel, setSel] = React.useState<string | null>('chilled');
    const towers: UI.SystemUnit[] = Array.from({ length: 6 }, (_, i) => ({
      id: 'ct' + i,
      name: `冷卻水塔 ${i + 1}`,
      kind: '開放式',
      tone: i === 4 ? 'warning' : 'normal',
    }));
    return (
      <div style={{ width: 320 }}>
        <UI.SystemDiagram
          label="空調系統圖"
          rows={[towers, [{ id: 'ch', name: '冰水主機', tone: 'danger', state: '停機' }]]}
          loops={[{ ...LOOPS[0], selectable: false }, LOOPS[1]]}
          zones={manyZones(60)}
          value={sel}
          onChange={setSel}
        />
      </div>
    );
  },
};

/** `fill`: in a box 640 px high the pipes take the free height. */
export const Fill = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', width: 520, height: 640 }}>
      <UI.SystemDiagram fill label="空調系統圖" rows={ROWS} loops={LOOPS} zones={ZONES} />
    </div>
  ),
};

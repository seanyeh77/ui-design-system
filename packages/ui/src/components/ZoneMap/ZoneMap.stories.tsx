import * as UI from '../../index';
import Preview, { ZONES } from './ZoneMap.preview';

export default { title: 'Data/ZoneMap', component: UI.ZoneMap };

export const Default = { render: () => <Preview /> };

/** `columns`: how many zones in a row. */
export const Columns = { render: () => <UI.ZoneMap label="設施分區" columns={4} zones={ZONES} min={20} max={30} /> };

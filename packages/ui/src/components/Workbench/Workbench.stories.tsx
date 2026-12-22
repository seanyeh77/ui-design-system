import * as UI from '../../index';
import Preview from './Workbench.preview';

export default { title: 'Pages/Workbench', component: UI.Workbench, parameters: { layout: 'fullscreen' } };

export const Default = { render: () => <Preview /> };

import * as UI from '../../index';
import Preview from './AppShell.preview';

export default { title: 'Pages/AppShell', component: UI.AppShell, parameters: { layout: 'fullscreen' } };

export const Default = { render: () => <Preview /> };

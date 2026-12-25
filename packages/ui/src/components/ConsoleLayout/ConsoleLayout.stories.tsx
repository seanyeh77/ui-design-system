import * as UI from '../../index';
import Preview, { Screen } from './ConsoleLayout.preview';

export default { title: 'Pages/ConsoleLayout', component: UI.ConsoleLayout, parameters: { layout: 'fullscreen' } };

export const Default = { render: () => <Preview /> };

/** Fixed columns in the top bar (`fixedTop`): press 回放, nothing in it moves. */
export const FixedTop = { render: () => <Screen fixedTop /> };

/** Stacked at any width (`mode="stacked"`): the top bar's KPIs on their own lines, side cards side by side where there
 *  is room. */
export const Stacked = { render: () => <Screen mode="stacked" /> };

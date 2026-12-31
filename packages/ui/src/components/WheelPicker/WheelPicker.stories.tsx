import * as UI from '../../index';
import Preview, { plans } from './WheelPicker.preview';

export default { title: 'Forms/WheelPicker', component: UI.WheelPicker };

export const Default = { render: () => <Preview /> };

export const Disabled = { render: () => <UI.WheelPicker label="機器大小" value="l" options={plans} disabled /> };

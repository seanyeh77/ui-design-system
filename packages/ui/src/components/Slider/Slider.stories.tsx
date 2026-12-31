import * as React from 'react';
import * as UI from '../../index';
import Preview from './Slider.preview';

export default { title: 'Forms/Slider', component: UI.Slider };

export const Default = { render: () => <Preview /> };

function Bare() {
  const [v, setV] = React.useState(0);
  return <UI.Slider label="縮放" hideLabel value={v} onChange={setV} min={-50} max={50} unit="%" />;
}
export const HiddenLabel = { render: () => <Bare /> };

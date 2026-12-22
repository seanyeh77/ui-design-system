import * as UI from '../../index';
import Preview from './PageHeader.preview';

export default { title: 'Layout/PageHeader', component: UI.PageHeader };

export const Default = { render: () => <Preview /> };

export const WithoutTitle = {
  render: () => <UI.PageHeader status={<UI.Badge status="done" />} meta="上次部署 2026/11/24（二）18:02" primary={{ label: '重新部署', onClick: () => {} }} />,
};

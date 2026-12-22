import * as UI from '../../index';
import Preview from './Link.preview';

export default { title: 'Navigation/Link', component: UI.Link };

export const Default = { render: () => <Preview /> };

export const RouterLink = {
  // The <a> stands in for a router's link component (NextLink, react-router Link).
  // eslint-disable-next-line ui/no-native-controls
  render: () => <UI.Link render={<a href="#orders" data-router="" />}>全部訂單</UI.Link>,
};

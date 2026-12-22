import * as UI from '../../index';

export const dsCard = { group: 'Navigation', height: 64 };

export default function Preview() {
  return (
    <div className="ui-row">
      <UI.Breadcrumb items={[{ label: '首頁', href: '#' }, { label: '專案', href: '#' }, { label: '叢集監控' }]} />
    </div>
  );
}

import * as UI from '../../index';

export const dsCard = { group: 'Actions', height: 80 };

export default function Preview() {
  return (
    <div className="ui-row">
      <UI.IconButton variant="quiet" label="設定" icon="sliders-horizontal" />
      <UI.IconButton variant="quiet" label="關閉" icon="x" />
      <UI.IconButton variant="quiet" label="收合側邊欄" icon="panel-left-close" />
    </div>
  );
}

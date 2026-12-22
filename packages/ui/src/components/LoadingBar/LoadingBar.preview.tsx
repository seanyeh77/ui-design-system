import * as UI from '../../index';

export const dsCard = { group: 'Data', height: 120 };

export default function Preview() {
  return (
    <div style={{ padding: 20, maxWidth: 420 }}>
      <div className="ui-field-label" style={{ marginBottom: 8 }}>
        載入資料中
      </div>
      <UI.LoadingBar />
    </div>
  );
}

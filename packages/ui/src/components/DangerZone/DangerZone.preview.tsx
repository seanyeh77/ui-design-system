import * as UI from '../../index';

export const dsCard = { group: 'Actions', height: 160 };

export default function Preview() {
  return (
    <div style={{ padding: 20 }}>
      <UI.DangerZone
        title="刪除帳號"
        description="刪除後，所有專案和資料都無法復原。"
        actionLabel="刪除帳號"
        onAction={() => {}}
        confirm={{ title: '刪除帳號？', body: '所有專案和資料會一起刪除，無法復原。' }}
      />
    </div>
  );
}

import * as UI from '../../index';

export const dsCard = { group: 'Feedback', height: 300 };

export default function Preview() {
  return (
    <UI.EmptyState
      title="三步驟開始使用"
      description="建立第一個專案後，成員、任務與進度都會顯示在這裡。"
      steps={['建立專案', '邀請成員', '新增第一個任務']}
      current={0}
      action={<UI.Button>新增</UI.Button>}
    />
  );
}

import * as UI from '../../index';

export const dsCard = { group: 'Navigation', height: 200 };

const STEPS: UI.StepperStep[] = [
  { id: 'read', title: '了解題目' },
  { id: 'setup', title: '準備環境', status: 'skipped' },
  { id: 'submit', title: '提交程式', description: '上傳程式，系統會編譯並跑小測資。', action: <UI.Button variant="primary">上傳程式</UI.Button> },
  { id: 'tune', title: '改進效能' },
  { id: 'bench', title: '多節點評測', status: 'locked' },
];

export default function Preview() {
  return (
    <div style={{ padding: 20, maxWidth: 860 }}>
      <UI.Stepper label="關卡進度" value="submit" steps={STEPS} />
    </div>
  );
}

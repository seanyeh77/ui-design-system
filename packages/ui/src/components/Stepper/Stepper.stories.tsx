import * as React from 'react';
import * as UI from '../../index';

export default { title: 'Navigation/Stepper', component: UI.Stepper };

const steps = (onNext: () => void): UI.StepperStep[] => [
  {
    id: 'read',
    title: '了解題目',
    description: '讀題目與評分方式。',
    action: (
      <UI.Button variant="primary" onClick={onNext}>
        開始
      </UI.Button>
    ),
  },
  {
    id: 'setup',
    title: '準備環境',
    description: '確認可以 SSH 連到叢集。',
    action: (
      <UI.Button variant="primary" onClick={onNext}>
        檢查連線
      </UI.Button>
    ),
  },
  {
    id: 'submit',
    title: '提交程式',
    description: '上傳程式，系統會編譯並跑小測資。',
    action: (
      <UI.Button variant="primary" onClick={onNext}>
        上傳程式
      </UI.Button>
    ),
  },
  {
    id: 'tune',
    title: '改進效能',
    description: '看評測紀錄，找出最慢的部分。',
    action: (
      <UI.Button variant="primary" onClick={onNext}>
        看評測紀錄
      </UI.Button>
    ),
  },
  { id: 'bench', title: '多節點評測', status: 'locked' },
];
const ids = ['read', 'setup', 'submit', 'tune'];
function Demo({ width, orientation }: { width?: number; orientation?: 'vertical' }) {
  const [at, setAt] = React.useState(2);
  return (
    <div style={{ maxWidth: width, padding: 16, background: 'var(--surface)', borderRadius: 'var(--radius-lg)' }}>
      <UI.Stepper label="關卡進度" value={ids[at]} steps={steps(() => setAt((a) => (a + 1) % ids.length))} orientation={orientation} />
    </div>
  );
}
/** Horizontal: one line of steps, the current one written out under it. */
export const Horizontal = { render: () => <Demo width={820} /> };
/** Under 560 px of its own width: the vertical list. */
export const Narrow = { render: () => <Demo width={360} /> };
/** orientation="vertical" at any width. */
export const Vertical = { render: () => <Demo orientation="vertical" width={640} /> };
/** A step that does not apply (skipped) and one that is locked. */
export const SkippedAndLocked = {
  render: () => (
    <UI.Stepper
      value="tune"
      steps={[
        { id: 'read', title: '了解題目' },
        { id: 'setup', title: '準備環境', status: 'skipped' },
        { id: 'submit', title: '提交程式' },
        { id: 'tune', title: '改進效能', description: '看評測紀錄，找出最慢的部分。' },
        { id: 'bench', title: '多節點評測', status: 'locked' },
      ]}
    />
  ),
};

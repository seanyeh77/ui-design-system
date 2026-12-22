import * as UI from '../../index';

export const dsCard = { group: 'Status', height: 520 };

const open = () => {};
const GROUPS: UI.ChecklistGroup[] = [
  {
    id: 'env',
    title: '環境',
    items: [
      { id: 'ssh', title: 'SSH 連線', status: 'passed', result: '連線 38 ms', onOpen: open },
      { id: 'mod', title: '載入模組', status: 'passed', result: 'gcc 13.2、openmpi 5.0', onOpen: open },
    ],
  },
  {
    id: 'test',
    title: '正確性',
    items: [
      { id: 't1', title: '小測資 1', status: 'passed', result: '答案正確，0.8 秒', onOpen: open },
      { id: 't2', title: '小測資 2', status: 'failed', result: '第 12 行輸出不同', onOpen: open },
      { id: 't3', title: '大測資', status: 'running', result: '執行中，已 3 秒', onOpen: open },
      { id: 'mem', title: '記憶體用量', status: 'waiting', onOpen: open },
    ],
  },
];

export default function Preview() {
  return (
    <div style={{ padding: 20, maxWidth: 760 }}>
      <UI.Checklist label="提交前檢查" groups={GROUPS} />
    </div>
  );
}

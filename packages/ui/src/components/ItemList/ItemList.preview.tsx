import * as UI from '../../index';

export const dsCard = { group: 'Data', height: 760 };

export const commands: UI.ItemListItem[] = [
  { name: 'git', description: '讀取版本資訊', value: '10 秒' },
  { name: 'curl', description: '下載更新檔', value: '沒有逾時', tone: 'warning' },
  { name: 'tar', description: '解壓縮', value: '30 秒' },
  { name: 'make', description: '重新編譯', value: '120 秒' },
  { name: 'rsync', description: '同步檔案', value: '沒有逾時', tone: 'warning' },
  { name: 'ssh', description: '連到其他機器', value: '15 秒' },
  { name: 'docker', description: '啟動容器', value: '60 秒' },
  { name: 'df', description: '檢查磁碟空間', value: '5 秒' },
  { name: 'ps', description: '列出程序', value: '5 秒' },
  { name: 'ip', description: '讀取網路介面', value: '5 秒' },
  { name: 'ping', description: '檢查連線', value: '3 秒' },
  { name: 'uname', description: '讀取系統版本', value: '2 秒' },
];

export default function Preview() {
  return (
    <div style={{ maxWidth: 760, display: 'grid', gap: 32 }}>
      <UI.ItemList
        code
        items={[
          {
            name: 'src/worker',
            description: '每 100 毫秒讀一次共享記憶體，把使用率、溫度和正在執行的程序整理成一個畫面；讀不到時保留上一次的數值，並標示已經過了幾秒。',
            value: '91 個函式',
          },
          { name: 'src/server', description: '處理 HTTP 請求', value: '18 個函式' },
          { name: 'src/cli', description: '解析命令列參數', value: '12 個函式' },
        ]}
      />
      <UI.ItemList code items={commands} />
    </div>
  );
}

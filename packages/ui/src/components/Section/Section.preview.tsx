import * as UI from '../../index';
import { commands } from '../ItemList/ItemList.preview';

export const dsCard = { group: 'Layout', height: 1500 };

const readme = `# README.md

在每台機器上執行一個小程式，定期記錄 **GPU** 和記憶體的使用情況，再由網頁一起顯示。

- 先執行 \`init\` 建立設定檔。
- 改完設定不用重新啟動，10 秒內生效。

| 設定 | 預設 |
|---|---|
| 多久讀一次 | 10 秒 |
| 資料保留 | 30 天 |

如果某台機器連不上，頁面會保留最後一次的數值並標示時間，其他機器不受影響。

\`\`\`sh
make
harness/run.sh
\`\`\`
`;

export default function Preview() {
  return (
    <div style={{ maxWidth: 860 }}>
      <UI.SectionGroup>
        <UI.Section icon="stack" color={1} title="元件" summary="3 個元件、121 個函式" defaultOpen>
          <UI.ItemList
            code
            items={[
              { name: 'src/worker', description: '讀共享記憶體並顯示', value: '91 個函式' },
              { name: 'src/server', description: '處理 HTTP 請求', value: '18 個函式' },
              { name: 'src/cli', description: '解析命令列參數', value: '12 個函式' },
            ]}
          />
        </UI.Section>
        <UI.Section icon="play" color={2} title="進入與結束" summary="2 個進入點、1 個結束點">
          <UI.Markdown>`main`（`src/cli/main.c:12`）與 `app_init`，由 **LD_PRELOAD** 載入。</UI.Markdown>
        </UI.Section>
        <UI.Section id="external" icon="terminal-window" color={4} title="外部指令" summary="12 個指令、2 個沒有逾時" defaultOpen>
          <UI.ItemList code items={commands} />
        </UI.Section>
        <UI.Section icon="file-text" color={3} title="文件摘錄" summary="README.md" defaultOpen>
          <UI.Markdown>{readme}</UI.Markdown>
        </UI.Section>
      </UI.SectionGroup>
    </div>
  );
}

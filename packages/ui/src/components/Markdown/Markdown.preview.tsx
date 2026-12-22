import * as UI from '../../index';

export const dsCard = { group: 'Code', height: 820 };

const readme = [
  '# 執行方式',
  '',
  '先跑 `make`，再用 **harness/run.sh** 啟動。評分方式見 [評分](docs/grading.md) 與 `harness/oracle.py:126`。',
  '',
  '- 修改 `controller.py` 前先跑全部的測試',
  '- 不要修改 `harness/` 底下的檔案',
  '',
  '```python',
  'def flow_priority(flow, link):',
  '    return 7 if flow.urgent else 0  # 越大越先送',
  '```',
  '',
  '| 測資 | 筆數 |',
  '|---|---|',
  '| small | 12 |',
  '| large | 480 |',
  '',
  '<details><summary>另有 49 處呼叫</summary>',
  '',
  '| 指令 | 位置 | namespace | 逾時 |',
  '|---|---|---|---|',
  '| `ip netns exec l3-r{as_id} ip -j route` | [`_sync_as`](fn:harness/controller.py:VirtualRouter._sync_as) `harness/controller.py:540` | l3-r{as_id} | 5 秒 |',
  '| `osken-manager --ofp-tcp-listen-port 6653 ...` | `harness/runtime.py:421` | 呼叫者的 namespace | 沒有 |',
  '',
  '</details>',
  '',
  '> [!WARNING]',
  '> 3 個指令沒有設逾時。',
  '',
  '## 路由器規格、BGP-4 協定與 IPv4 轉送需求的參考資料',
  '',
  '- [RFC 1812: Requirements for IP Version 4 Routers](https://www.rfc-editor.org/rfc/rfc1812)',
  '- [RFC 4271: A Border Gateway Protocol 4 (BGP-4)](https://www.rfc-editor.org/rfc/rfc4271)',
  '',
  '```sh',
  'make test',
  '```',
].join('\n');

export default function Preview() {
  return (
    <div style={{ maxWidth: 720 }}>
      <UI.Markdown
        refHref={(r) => '#' + r}
        linkHref={(x) => '#' + x}
        // Words with an explanation: dashed underline, first time in each paragraph, list item or cell.
        terms={[
          { term: '測試', text: '`harness/` 裡的自動測試；評分用的是同一套。' },
          { term: 'namespace', text: 'Linux 隔開網路設定的單位；每個虛擬路由器有自己的一份路由表。' },
        ]}
      >
        {readme}
      </UI.Markdown>
    </div>
  );
}

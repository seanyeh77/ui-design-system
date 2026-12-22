import * as UI from '../../index';
import Preview from './Markdown.preview';

export default { title: 'Data/Markdown', component: UI.Markdown };

export const Default = { render: () => <Preview /> };

export const Inline = {
  render: () => <UI.Markdown inline>{'先跑 `make`，再用 **harness/run.sh** 啟動。'}</UI.Markdown>,
};
const notes = `[\`VirtualRouter._sync_as\`](fn:harness/controller.py:VirtualRouter._sync_as) \`harness/controller.py:540\` 呼叫 [\`_monitor_loop\`](fn:harness/controller.py:_monitor_loop)，每 5 秒同步一次路由。 [AI](ai:)

環境變數 \`APP_SHM\` 決定共用記憶體的名稱，見 [設定說明](fn:docs/config.md)。`;
export const NamesAndAiMark = {
  render: () => (
    <div style={{ maxWidth: 720 }}>
      <UI.Markdown schemes={['fn']} linkHref={(h) => '#' + h} refHref={(r) => '#' + r}>
        {notes}
      </UI.Markdown>
    </div>
  ),
};

/** terms: words in plain text get an explanation (Term variant="inline"); [詞](term:詞) marks one explicitly. */
export const Terms = {
  render: () => (
    <div style={{ maxWidth: 720 }}>
      <UI.Markdown
        terms={[
          { term: 'cookie', text: '瀏覽器替網站保存的一小段文字，之後每次請求都會帶上。' },
          { term: 'session', title: '工作階段', text: '伺服器記住同一位使用者的一段期間，靠 cookie 認出是誰。' },
        ]}
      >
        {'登入後伺服器寫入 cookie，之後每次請求都帶上這個 cookie。\n\n[工作階段](term:session) 過期時要重新登入。'}
      </UI.Markdown>
    </div>
  ),
};

import * as UI from '../../index';

export const dsCard = { group: 'Navigation', height: 160 };

export default function Preview() {
  return (
    <div className="ui-stack">
      <p style={{ margin: 0 }}>
        這筆訂單已出貨，<UI.Link href="#order">查看訂單</UI.Link>；退貨規定見
        <UI.Link href="https://example.com/help" external>
          使用說明
        </UI.Link>
        。
      </p>
      <UI.Markdown>沒有 class 的連結（Markdown 內容）：[舊頁面](#legacy)。</UI.Markdown>
    </div>
  );
}

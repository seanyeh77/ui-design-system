import * as UI from '../../index';

export const dsCard = { group: 'Code', height: 420 };

const code = [
  'int trace_post_send(struct ibv_qp *qp, struct ibv_send_wr *wr, struct ibv_send_wr **bad_wr)',
  '{',
  '    struct app_hook_context *h = app_hook_context_get(qp->context, APP_HOOK_POST_SEND, __func__);',
  '    int ret;',
  '    app_span_begin(ctx, OP_POST_SEND);',
  '    ret = h->post_send(qp, wr, bad_wr); /* original */',
  '    app_span_end_args(ctx, OP_POST_SEND, wr->num_sge, ret);',
  '    return ret;',
  '}',
].join('\n');
// Names that are links: hold Ctrl or ⌘ and click, or Tab into the code and use ← → and Enter.
const links = [
  { line: 72, text: 'app_hook_context_get', label: 'app_hook_context_get，定義在 src/server/hook.c:88', def: 'src/server/hook.c:88' },
  { line: 74, text: 'app_span_begin', label: 'app_span_begin，定義在 src/server/span.c:31', def: 'src/server/span.c:31' },
  { line: 76, text: 'app_span_end_args', label: 'app_span_end_args，定義在 src/server/span.c:57', def: 'src/server/span.c:57' },
];

export default function Preview() {
  return (
    <div style={{ maxWidth: 620 }}>
      <UI.CodeView
        file="src/server/hooks/ops.c"
        fileHref="#"
        code={code}
        start={70}
        target={75}
        links={links}
        // Words in comments and strings with an explanation: dashed underline, card after 500 ms.
        terms={[
          {
            term: 'original',
            text: '原本函式庫裡的 `post_send`；追蹤函式庫攔截後再呼叫它。',
            action: { label: '看它出現的地方', onClick: () => {} },
          },
        ]}
        onLink={() => {}}
        preview={(l) => (
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{l.text}</div>
            <div>
              定義在 <UI.InlineCode href="#">{l.def}</UI.InlineCode>
            </div>
          </div>
        )}
      />
    </div>
  );
}

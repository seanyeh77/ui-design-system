import * as UI from '../../index';

export const dsCard = { group: 'Layout', height: 420 };

// A code panel beside the diagram: drag the divider, use ← → Home End, or double-click it for 420 px again.
const CODE =
  '/* Ring buffer shared with worker through APP_SHM. When the ring is full the new record is dropped and -EAGAIN is returned; callers count the drop instead of retrying. */\n' +
  'int ring_push(struct ring *r, const struct rec *x)\n{\n    if (ring_full(r))\n        return -EAGAIN; /* worker reads slower than the hooks write: keep the old records, drop this one */\n' +
  '    r->buf[r->head++ & r->mask] = *x;\n    return 0;\n}';

export default function Preview() {
  return (
    <div style={{ padding: 20 }}>
      <UI.SplitPane
        a={
          <UI.Card title="架構">
            <p style={{ margin: 0 }}>選一個函式，右邊的面板顯示它的程式碼。</p>
          </UI.Card>
        }
        b={<UI.CodeView file="src/server/ring.c" start={40} target={45} language="c" code={CODE} />}
        defaultB={420}
        minA={360}
        minB={280}
        storageKey="preview-split"
      />
    </div>
  );
}

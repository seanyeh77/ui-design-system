import * as UI from '../../index';

export const dsCard = { group: 'Code', height: 220 };

export default function Preview() {
  return (
    <div style={{ maxWidth: 520 }}>
      <UI.Suggestion before="`flush_ring` 在 `ring.c:96` 把資料寫回檔案。" after="`flush_ring` 在 `ring.c:104` 把資料寫回檔案。" />
    </div>
  );
}

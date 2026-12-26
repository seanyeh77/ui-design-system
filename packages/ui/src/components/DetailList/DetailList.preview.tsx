import * as UI from '../../index';

export const dsCard = { group: 'Data', height: 400 };

export default function Preview() {
  return (
    <UI.Page>
      <UI.DetailList
        items={[
          { label: '定義', value: <UI.InlineCode>src/server/hooks/ops.c:55</UI.InlineCode>, href: '#def' },
          { label: '元件', value: 'src/server' },
          { label: '關係', value: '1 個 caller，呼叫 4 個 repo 內的函式' },
          { label: '怎麼找到的', value: <UI.Tag>編譯器</UI.Tag> },
          { label: '規格', value: 'POSIX shm_open', href: 'https://pubs.opengroup.org/onlinepubs/9799919799/functions/shm_open.html', external: true },
        ]}
      />
      <UI.DetailList
        layout="columns"
        items={[
          { label: '擁有者', value: '王小明' },
          { label: '難度', value: '入門' },
          { label: '主題', value: 'Docker、Linux' },
          { label: '順序', value: '自由選擇' },
        ]}
      />
    </UI.Page>
  );
}

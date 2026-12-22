import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Code', height: 420 };

const starter = [
  '#include <stdio.h>',
  '',
  'int main(void) {',
  '    int n, sum = 0;',
  '    scanf("%d", &n);',
  '    for (int i = 1; i <= n; i++) sum += i',
  '    printf("%d\\n", sum);',
  '    return 0;',
  '}',
].join('\n');

export default function Preview() {
  const [c, setC] = React.useState(starter);
  const [l, setL] = React.useState<UI.EditorLanguage>('c');
  return (
    <div style={{ maxWidth: 720 }}>
      <UI.CodeEditor
        label="程式碼"
        fileName="main.c"
        value={c}
        onChange={setC}
        language={l}
        onLanguageChange={setL}
        languages={['c', 'cpp', 'py']}
        resetValue={starter}
        // The page's compile result: line 6 lacks a semicolon.
        errors={[{ line: 6, column: 42, message: '缺少「;」' }]}
        actions={<UI.Button variant="primary">送出</UI.Button>}
      />
    </div>
  );
}

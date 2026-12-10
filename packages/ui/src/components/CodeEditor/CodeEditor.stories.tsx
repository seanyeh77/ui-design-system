import * as React from 'react';
import * as UI from '../../index';

export default { title: 'Data/CodeEditor', component: UI.CodeEditor };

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

// The page's compile result: line 6 lacks a semicolon. 「送出」 is the page's own button in the top bar.
function Submit() {
  const [code, setCode] = React.useState(starter);
  const [language, setLanguage] = React.useState<UI.EditorLanguage>('c');
  return (
    <div style={{ maxWidth: 720 }}>
      <UI.CodeEditor
        label="程式碼"
        fileName="main.c"
        value={code}
        onChange={setCode}
        language={language}
        onLanguageChange={setLanguage}
        languages={['c', 'cpp', 'py']}
        resetValue={starter}
        errors={[{ line: 6, column: 42, message: '缺少「;」' }]}
        actions={<UI.Button variant="primary">送出</UI.Button>}
      />
    </div>
  );
}
export const Default = { render: () => <Submit /> };

const python = [
  'def fib(n: int) -> int:',
  '    """The n-th Fibonacci number."""',
  '    a, b = 0, 1',
  '    for _ in range(n):',
  '        a, b = b, a + b',
  '    return a',
  '',
  'print(fib(10))  # 55',
].join('\n');

// A fixed height: the code scrolls inside. Uncontrolled.
export const FixedHeight = {
  render: () => (
    <div style={{ maxWidth: 560 }}>
      <UI.CodeEditor label="程式碼" fileName="fib.py" defaultValue={python} height={200} />
    </div>
  ),
};

// Read-only: selectable and copyable, no 「重設」, the menu disabled.
export const ReadOnly = {
  render: () => (
    <div style={{ maxWidth: 560 }}>
      <UI.CodeEditor
        label="範例程式"
        fileName="main.cpp"
        defaultValue={'int main() {\n    return 0;\n}'}
        languages={['c', 'cpp']}
        defaultLanguage="cpp"
        readOnly
      />
    </div>
  ),
};

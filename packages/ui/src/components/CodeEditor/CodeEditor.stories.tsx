import * as UI from '../../index';
import Preview from './CodeEditor.preview';

export default { title: 'Data/CodeEditor', component: UI.CodeEditor };

export const Default = { render: () => <Preview /> };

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

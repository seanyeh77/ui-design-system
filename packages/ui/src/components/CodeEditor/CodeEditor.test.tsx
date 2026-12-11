import { expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent as rtlUserEvent } from '@testing-library/user-event';
import * as React from 'react';
import { CodeEditor, type CodeEditorHandle, type CodeEditorProps } from '../../index';

/** Renders an editor and waits for CodeMirror to take over from the plain text. */
async function editor(props: Partial<CodeEditorProps> = {}) {
  const ref = React.createRef<CodeEditorHandle>();
  const onChange = vi.fn();
  const r = render(<CodeEditor label="程式碼" ref={ref} onChange={onChange} {...props} />);
  const content = await waitFor(() => {
    const el = r.container.querySelector<HTMLElement>('.cm-content');
    if (!el) throw new Error('CodeMirror has not loaded');
    return el;
  });
  return { ...r, ref, onChange, content };
}

const status = (container: HTMLElement) => container.querySelector('.ui-ce-pos')?.textContent;

test('shows the code as plain text first, then CodeMirror in its place', async () => {
  const { container, content } = await editor({ defaultValue: 'int a;\nint b;', fileName: 'a.c' });
  expect(content.getAttribute('aria-label')).toBe('程式碼');
  expect(container.querySelector('.ui-ce-static')).not.toBeVisible();
  expect([...container.querySelectorAll('.cm-lineNumbers .cm-gutterElement')].map((e) => e.textContent)).toContain('2');
  // CodeView's colours: int is a keyword.
  const kw = [...content.querySelectorAll('.is-keyword')].map((e) => e.textContent);
  expect(kw).toContain('int');
});

test('typing changes the value', async () => {
  const { ref, onChange } = await editor({ defaultValue: 'int a;' });
  ref.current?.goTo(1, 7);
  await userEvent.keyboard('x');
  expect(onChange).toHaveBeenLastCalledWith('int a;x');
});

test('Tab indents 4 spaces at the cursor; Escape then Tab leaves the editor', async () => {
  const { ref, onChange, container, content } = await editor({ defaultValue: 'a\nb' });
  ref.current?.goTo(2, 1);
  await userEvent.keyboard('{Tab}');
  expect(onChange).toHaveBeenLastCalledWith('a\n    b');
  await waitFor(() => expect(status(container)).toBe('第 2 行，第 5 欄'));
  expect(content.contains(document.activeElement)).toBe(true);
  await userEvent.keyboard('{Escape}{Tab}');
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(content.contains(document.activeElement)).toBe(false);
});

test('an error marks its line and gutter and shows its message at the end', async () => {
  const { container } = await editor({ defaultValue: 'int a;\nint b\nint c;', errors: [{ line: 2, message: '缺少「;」' }] });
  const lines = container.querySelectorAll('.cm-line.is-error');
  expect(lines).toHaveLength(1);
  expect(lines[0].querySelector('.ui-ce-msg')?.textContent).toBe('缺少「;」');
  expect(lines[0].textContent).toBe('int b缺少「;」');
  expect(container.querySelector('.cm-gutterElement.is-error')?.textContent).toBe('2');
  expect(getComputedStyle(lines[0]).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
});

test('the error count moves the cursor to the first error', async () => {
  const { container, content } = await editor({
    defaultValue: 'int a;\nint b\nint c',
    errors: [
      { line: 3, message: '缺少「;」' },
      { line: 2, column: 6, message: '缺少「;」' },
    ],
  });
  const button = screen.getByRole('button', { name: '2 個錯誤' });
  await rtlUserEvent.setup().click(button);
  await waitFor(() => expect(status(container)).toBe('第 2 行，第 6 欄'));
  expect(content.contains(document.activeElement)).toBe(true);
});

test('the language menu changes the language', async () => {
  const onLanguageChange = vi.fn();
  const { container } = await editor({ defaultValue: 'x = 1', languages: ['c', 'py'], onLanguageChange });
  expect(container.querySelector('.ui-ce-status')?.textContent).toContain('C 語言');
  const user = rtlUserEvent.setup();
  await user.click(screen.getByRole('combobox', { name: '程式語言' }));
  await user.click(await screen.findByRole('option', { name: 'Python' }));
  expect(onLanguageChange).toHaveBeenCalledWith('py');
  expect(container.querySelector('.ui-ce-status')?.textContent).toContain('Python');
});

test('複製 copies the code; 重設 puts the starting code back', async () => {
  // Set up first: user-event puts its own clipboard on navigator.
  const user = rtlUserEvent.setup();
  const writeText = vi.fn(() => Promise.resolve());
  vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({ writeText } as unknown as Clipboard);
  const onReset = vi.fn();
  const { ref, onChange } = await editor({ defaultValue: 'int a;', resetValue: 'int a;', onReset });
  ref.current?.goTo(1, 7);
  await userEvent.keyboard('x');
  await user.click(screen.getByRole('button', { name: '複製' }));
  expect(writeText).toHaveBeenCalledWith('int a;x');
  await screen.findByRole('button', { name: '已複製' });
  await user.click(screen.getByRole('button', { name: '重設' }));
  expect(onChange).toHaveBeenLastCalledWith('int a;');
  expect(onReset).toHaveBeenCalled();
  vi.restoreAllMocks();
});

test('a controlled value from the page replaces the code without calling onChange', async () => {
  function Page() {
    const [code, setCode] = React.useState('a');
    return (
      <>
        <button type="button" onClick={() => setCode('b\nc')}>
          換
        </button>
        <CodeEditor label="程式碼" value={code} onChange={setCode} />
      </>
    );
  }
  const { container } = render(<Page />);
  await waitFor(() => expect(container.querySelector('.cm-content')).not.toBeNull());
  await rtlUserEvent.setup().click(screen.getByRole('button', { name: '換' }));
  await waitFor(() => expect(container.querySelector('.cm-content')?.textContent).toBe('bc'));
});

test('read-only: no 重設, and typing changes nothing', async () => {
  const { ref, onChange, content } = await editor({ defaultValue: 'int a;', resetValue: '', readOnly: true });
  expect(screen.queryByRole('button', { name: '重設' })).toBeNull();
  expect(content.getAttribute('aria-readonly')).toBe('true');
  ref.current?.goTo(1, 1);
  await userEvent.keyboard('x');
  expect(onChange).not.toHaveBeenCalled();
});

test('a height scrolls the code inside it; without one the editor is at least 10 lines tall', async () => {
  const code = Array.from({ length: 40 }, (_, i) => `line ${i + 1}`).join('\n');
  const fixed = await editor({ defaultValue: code, height: 200 });
  expect(fixed.container.querySelector<HTMLElement>('.ui-ce-body')?.getBoundingClientRect().height).toBe(200);
  fixed.unmount();
  const short = await editor({ defaultValue: 'a' });
  expect(short.container.querySelector<HTMLElement>('.cm-editor')?.getBoundingClientRect().height).toBeGreaterThanOrEqual(236);
});

test('codeTheme: the root is a code surface with data-code-theme; contrast changes its ground in dark', async () => {
  document.documentElement.setAttribute('data-theme', 'dark');
  try {
    const { container } = render(
      <>
        <CodeEditor label="頁面" defaultValue="a" />
        <CodeEditor label="對比" defaultValue="a" codeTheme="contrast" />
      </>,
    );
    const [page, contrast] = [...container.querySelectorAll<HTMLElement>('.ui-ce')];
    expect(page.classList.contains('ui-code-ground')).toBe(true);
    expect(page.hasAttribute('data-code-theme')).toBe(false);
    expect(contrast.getAttribute('data-code-theme')).toBe('contrast');
    expect(getComputedStyle(contrast).backgroundColor).toBe('rgb(10, 10, 10)');
    expect(getComputedStyle(page).backgroundColor).not.toBe('rgb(10, 10, 10)');
  } finally {
    document.documentElement.removeAttribute('data-theme');
  }
});

test('mounts CodeMirror styles without a <style> element, so a CSP of style-src self keeps them', async () => {
  const { content } = await editor({ defaultValue: 'int a;' });
  // CodeMirror's own rules are scoped by its generated classes, which start with ͼ.
  const styleTags = [...document.querySelectorAll('style')].filter((s) => s.textContent?.includes('ͼ'));
  expect(styleTags).toHaveLength(0);
  const rules = document.adoptedStyleSheets.flatMap((s) => [...s.cssRules].map((r) => r.cssText));
  expect(rules.some((r) => r.includes('ͼ') && r.includes('.cm-content'))).toBe(true);
  // A CodeMirror base rule and the lineWrapping rule apply.
  expect(getComputedStyle(content).whiteSpace).toMatch(/pre-wrap|break-spaces/);
});

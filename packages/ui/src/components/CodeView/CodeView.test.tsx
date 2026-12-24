import { expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import * as React from 'react';
import { CodeView, format, setLocale, type CodeViewHandle } from '../../index';

test('the language reads as a language, not a button', () => {
  const { container } = render(<CodeView file="src/ibmon/child.c" code={'int main(void) {}\n'} />);
  const lang = container.querySelector('.ui-cv-lang');
  expect(lang?.tagName).toBe('SPAN');
  expect(lang?.textContent).toBe('程式語言：C 語言');
  expect(lang?.querySelector('.ui-visually-hidden')?.textContent).toBe('程式語言：');
});

test('a wrapped line never splits an operator, and its continuation is marked', async () => {
  const code = '    return &rd->ring->entries[(rd->ring->head + 1) % rd->ring->capacity]; /* next */\n';
  const { container } = render(
    <div style={{ width: 300 }}>
      <CodeView file="src/libibtrace/ring.c" code={code} />
    </div>,
  );
  const text = container.querySelector<HTMLElement>('.ui-cv-text');
  if (!text) throw new Error('no line');
  // It wraps: more than one 20 px line (two or three, by the font of the machine).
  expect(text.getBoundingClientRect().height).toBeGreaterThanOrEqual(40);
  const ops = container.querySelectorAll('.ui-cv-op');
  expect([...ops].filter((o) => o.textContent === '->').length).toBe(6);
  for (const op of ops) expect(op.getClientRects().length).toBe(1);
  expect(getComputedStyle(text).backgroundImage).toContain('linear-gradient');
  // Copying gives the code back unchanged: no line number, no 「第 1 行」.
  const sel = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(text);
  sel?.removeAllRanges();
  sel?.addRange(range);
  expect(sel?.toString()).toBe(code.trimEnd());
  sel?.removeAllRanges();
});

test('each line is its own item for screen readers, and the target line can take focus', () => {
  const ref = React.createRef<CodeViewHandle>();
  const { container } = render(<CodeView ref={ref} file="src/ibmon/main.c" start={62} target={63} code={'pid_t ibmon_spawn(void)\n{\n  return 0;\n}\n'} />);
  const lines = container.querySelectorAll('[role="listitem"]');
  expect(lines.length).toBe(4);
  expect(lines[1].querySelector('.ui-cv-text')?.textContent).toBe('第 63 行：{');
  // a screen reader drops leading spaces: the indentation is said with the line number
  expect(lines[2].querySelector('.ui-cv-sr')?.textContent).toBe('第 64 行，縮排 2 格：');
  expect(lines[1].querySelector('.ui-cv-num')?.getAttribute('aria-hidden')).toBe('true');
  expect(lines[1].getAttribute('aria-current')).toBe('location');
  expect(container.querySelector('pre')?.getAttribute('aria-label')).toBe('程式碼');
  ref.current?.focusTarget();
  expect(document.activeElement).toBe(lines[1]);
});

test('CodeView: English labels use a plain colon', () => {
  setLocale('en');
  try {
    const { container } = render(<CodeView file="src/a.c" code={'a\nb'} start={48} />);
    const sr = [...container.querySelectorAll('.ui-visually-hidden')].map((e) => e.textContent ?? '');
    expect(sr.join('|')).not.toContain('：');
    expect(sr).toContain('Line 48: ');
    const tabbed = render(<CodeView file="src/a.py" code={'if a:\n\tb\n'} start={1} />).container;
    expect([...tabbed.querySelectorAll('.ui-cv-sr')].map((e) => e.textContent)).toEqual(['Line 1: ', 'Line 2, indented 1 tabs: ']);
    expect(sr).toContain('Language: ');
  } finally {
    setLocale('zh-TW');
  }
});

test('format.number follows setLocale, not the browser', () => {
  setLocale('en');
  try {
    expect(format.number(1033)).toBe('1,033');
  } finally {
    setLocale('zh-TW');
  }
  setLocale('de-DE');
  try {
    expect(format.number(1033)).toBe('1.033');
  } finally {
    setLocale('zh-TW');
  }
});

test('CodeView: paths in comments and strings become links with refHref; code and bare names do not', async () => {
  const onRef = vi.fn();
  const code = '/* see docs/design/ring-overrun.md and ring.c:42 */\nint a = b / c; // printf.h\nopen("src/app.c");';
  render(<CodeView file="src/x.c" code={code} refHref={(p) => (p.startsWith('docs/') ? '#' + p : undefined)} />);
  const link = screen.getByRole('link', { name: 'docs/design/ring-overrun.md' });
  expect(link.getAttribute('href')).toBe('#docs/design/ring-overrun.md');
  // refHref returns nothing for these: plain text.
  expect(screen.queryByRole('link', { name: 'ring.c:42' })).toBeNull();
  expect(screen.queryByRole('link', { name: 'src/app.c' })).toBeNull();
  const { container } = render(<CodeView file="src/y.c" code={code} onRef={onRef} />);
  const refs = [...container.querySelectorAll('.ui-cv-ref')].map((e) => e.textContent);
  expect(refs).toEqual(['docs/design/ring-overrun.md', 'ring.c:42', 'src/app.c']);
  await userEvent.setup().click(screen.getByRole('button', { name: 'ring.c:42' }));
  expect(onRef).toHaveBeenCalledWith('ring.c:42', expect.anything());
});

test('CodeView: Home, End, PageUp, PageDown move by line (CA); [ and ] by section, read with its name (CB)', async () => {
  const code = Array.from({ length: 60 }, (_, i) => (i === 9 ? 'def start(self):' : i === 39 ? 'def _run(self, pkt):' : `    x = ${i}`)).join('\n');
  render(
    <CodeView
      code={code}
      file="controller.py"
      sections={[
        { line: 10, label: '函式 start' },
        { line: 40, label: '函式 _run' },
      ]}
    />,
  );
  const user = userEvent.setup();
  const pre = screen.getByLabelText('程式碼');
  expect(pre.getAttribute('aria-keyshortcuts')).toBe('Home End PageUp PageDown [ ] ?');
  pre.focus();
  const at = () => (document.activeElement instanceof HTMLElement ? document.activeElement.dataset.n : undefined);
  await user.keyboard('{End}');
  expect(at()).toBe('60');
  await user.keyboard('{Home}');
  expect(at()).toBe('1');
  await user.keyboard('{PageDown}');
  expect(at()).toBe('21');
  await user.keyboard('{PageUp}');
  expect(at()).toBe('1');
  await user.keyboard(']');
  expect(at()).toBe('10');
  await user.keyboard(']');
  expect(at()).toBe('40');
  await waitFor(() => expect(document.querySelector('[data-ui-announcer]')?.textContent).toBe('函式 _run，第 40 行'));
  await user.keyboard('[[');
  expect(at()).toBe('10');
});

test('CodeView line numbers (VA): 12 px from the left edge, 16 px before the code', () => {
  const { container } = render(<CodeView code={'int a;\nint b;'} start={70} />);
  const cv = container.querySelector('.ui-cv') as HTMLElement;
  const num = cv.querySelector('.ui-cv-num') as HTMLElement;
  const range = document.createRange();
  range.selectNodeContents(num);
  const digits = range.getBoundingClientRect();
  expect(Math.round(digits.left - cv.getBoundingClientRect().left)).toBe(12);
  const text = cv.querySelector('.ui-cv-text') as HTMLElement;
  expect(Math.round(text.getBoundingClientRect().left - digits.right)).toBe(16);
});

const LAB3 = [
  'def main(argv=None):',
  '    args = parse_args(argv)',
  '    # Deployment steps: harness/runtime.py:591',
  '    emit(runtime.deploy(args.plane))',
  '    rt = runtime',
  '    rt.deploy(args.plane)',
  '    return emit(args)',
].join('\n');

test('links: whole names by col or by the first match; a name that does not match is left out with a warning', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    const links = [
      { line: 51, text: 'parse_args', col: 12 },
      { line: 53, text: 'emit', col: 5 },
      { line: 53, text: 'runtime.deploy', label: 'runtime.deploy，定義在 harness/runtime.py:591' },
      // not in the code as a whole name: rt.deploy is not runtime.deploy
      { line: 55, text: 'runtime.deploy' },
      // wrong column
      { line: 56, text: 'emit', col: 3 },
      { line: 99, text: 'emit' },
    ];
    const { container } = render(<CodeView file="harness/lab3.py" code={LAB3} start={50} target={53} links={links} refHref={(p) => '#' + p} />);
    const names = [...container.querySelectorAll<HTMLElement>('.ui-cv-name')];
    expect(names.map((a) => a.textContent)).toEqual(['parse_args', 'emit', 'runtime.deploy']);
    expect(names[2].getAttribute('aria-label')).toBe('runtime.deploy，定義在 harness/runtime.py:591');
    // the whole dotted name is one link, even when the tokenizer splits it
    expect(names[2].closest('[role="listitem"]')?.getAttribute('data-n')).toBe('53');
    // one Tab stop: names and paths are reached with the arrow keys
    for (const a of container.querySelectorAll<HTMLElement>('.ui-cv-name, .ui-cv-ref')) expect(a.tabIndex).toBe(-1);
    const said = warn.mock.calls.map((c) => String(c[0])).join('\n');
    expect(said).toContain('line 55 has no whole "runtime.deploy"');
    expect(said).toContain('line 56 column 3 is not "emit"');
    expect(said).toContain('line 99 is not in the code');
  } finally {
    warn.mockRestore();
  }
});

test('links: a plain click selects text, Ctrl or ⌘ + click and Enter open the link', async () => {
  const user = userEvent.setup();
  const onLink = vi.fn();
  const links = [{ line: 53, text: 'runtime.deploy', href: '#deploy', id: 'f591' }];
  const { container } = render(<CodeView code={LAB3} start={50} links={links} onLink={onLink} />);
  const a = container.querySelector('.ui-cv-name') as HTMLElement;
  await user.click(a);
  expect(onLink).not.toHaveBeenCalled();
  expect(location.hash).not.toBe('#deploy');
  await user.keyboard('{Control>}');
  await user.click(a);
  await user.keyboard('{/Control}');
  expect(onLink).toHaveBeenCalledTimes(1);
  // the same object that was passed in, with the page's own fields
  expect(onLink.mock.calls[0][0]).toBe(links[0]);
  expect(location.hash).not.toBe('#deploy');
  a.focus();
  await user.keyboard('{Enter}');
  expect(onLink).toHaveBeenCalledTimes(2);
});

test('links: Ctrl or ⌘ held over the code arms the names', async () => {
  const user = userEvent.setup();
  const { container } = render(<CodeView code={LAB3} start={50} links={[{ line: 53, text: 'emit' }]} />);
  const pre = container.querySelector('pre') as HTMLElement;
  await user.hover(pre);
  await user.keyboard('{Control>}');
  expect(pre.classList.contains('is-armed')).toBe(true);
  await user.keyboard('{/Control}');
  expect(pre.classList.contains('is-armed')).toBe(false);
});

test('links: ↑ ↓ move by line, ← → between links, Esc back to the line and then to the code', async () => {
  const user = userEvent.setup();
  const links = [
    { line: 51, text: 'parse_args' },
    { line: 53, text: 'emit' },
    { line: 53, text: 'runtime.deploy' },
  ];
  const { container } = render(<CodeView file="harness/lab3.py" code={LAB3} start={50} target={53} links={links} refHref={(p) => '#' + p} />);
  const pre = container.querySelector('pre') as HTMLElement;
  const line = (n: number) => container.querySelector(`[data-n="${n}"]`);
  pre.focus();
  await user.keyboard('{ArrowDown}');
  expect(document.activeElement).toBe(line(53));
  await user.keyboard('{ArrowUp}');
  expect(document.activeElement).toBe(line(52));
  // the path in the comment is a stop too
  await user.keyboard('{ArrowRight}');
  expect(document.activeElement?.textContent).toBe('harness/runtime.py:591');
  await user.keyboard('{ArrowRight}');
  expect(document.activeElement?.textContent).toBe('emit');
  await user.keyboard('{ArrowRight}');
  expect(document.activeElement?.textContent).toBe('runtime.deploy');
  // the last link stays put
  await user.keyboard('{ArrowRight}');
  expect(document.activeElement?.textContent).toBe('runtime.deploy');
  await user.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}');
  expect(document.activeElement?.textContent).toBe('parse_args');
  await user.keyboard('{Escape}');
  expect(document.activeElement).toBe(line(51));
  await user.keyboard('{Escape}');
  expect(document.activeElement).toBe(pre);
  // one Tab stop: the next Tab leaves the code
  await user.keyboard('{ArrowRight}');
  expect(document.activeElement?.textContent).toBe('emit');
  expect(pre.getAttribute('aria-keyshortcuts')).toContain('ArrowLeft');
});

test('links: without links the arrow keys still scroll, as before', async () => {
  const user = userEvent.setup();
  const { container } = render(<CodeView code={LAB3} start={50} target={53} />);
  const pre = container.querySelector('pre') as HTMLElement;
  pre.focus();
  await user.keyboard('{ArrowDown}');
  expect(document.activeElement).toBe(pre);
  expect(pre.getAttribute('aria-keyshortcuts')).not.toContain('ArrowLeft');
});

test('links: the preview shows after 500 ms of keyboard focus, and Esc closes it', async () => {
  const user = userEvent.setup();
  const links = [{ line: 53, text: 'runtime.deploy' }];
  const { container } = render(<CodeView code={LAB3} start={50} target={53} links={links} preview={(l) => <span>預覽 {l.text}</span>} />);
  (container.querySelector('pre') as HTMLElement).focus();
  await user.keyboard('{ArrowRight}');
  expect(document.activeElement?.textContent).toBe('runtime.deploy');
  expect(screen.queryByText('預覽 runtime.deploy')).toBeNull();
  await waitFor(() => expect(screen.getByText('預覽 runtime.deploy')).toBeTruthy(), { timeout: 1500 });
  const card = screen.getByText('預覽 runtime.deploy').closest('.ui-cv-preview') as HTMLElement;
  expect(document.activeElement?.getAttribute('aria-describedby')).toBe(card.id);
  // no native tooltip next to the card
  expect(document.activeElement?.hasAttribute('title')).toBe(false);
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByText('預覽 runtime.deploy')).toBeNull());
  expect(document.activeElement?.textContent).toBe('runtime.deploy');
});

test('links: a name split by wrapping stays one link', () => {
  const code = '        ctl.attach(router, priority=Oracle.flow_priority_for_the_router(router, args.plane, default=DEFAULT_PRIORITY))';
  const { container } = render(
    <div style={{ width: 300 }}>
      <CodeView code={code} links={[{ line: 1, text: 'Oracle.flow_priority_for_the_router' }]} />
    </div>,
  );
  const a = container.querySelectorAll('.ui-cv-name');
  expect(a.length).toBe(1);
  expect(a[0].textContent).toBe('Oracle.flow_priority_for_the_router');
  expect(getComputedStyle(a[0]).textDecorationStyle).toBe('dotted');
});

test('keys: nothing on screen until asked; the keyboard button or ? opens the list, Esc closes it back to the code', async () => {
  const user = userEvent.setup();
  render(<CodeView code={'int a;\nint b;'} file="x.c" />);
  expect(document.querySelector('.ui-cv-keylist')).toBeNull();
  const pre = screen.getByRole('region', { name: 'x.c' }).querySelector('pre') as HTMLElement;
  pre.focus();
  expect(document.querySelector('.ui-cv-keylist')).toBeNull();
  await user.keyboard('?');
  await waitFor(() => expect(document.querySelector('.ui-cv-keylist')).not.toBeNull());
  await user.keyboard('{Escape}');
  await waitFor(() => expect(document.querySelector('.ui-cv-keylist')).toBeNull());
  await waitFor(() => expect(document.activeElement).toBe(pre));
  await user.click(screen.getByRole('button', { name: '鍵盤操作' }));
  await waitFor(() => expect(document.querySelector('.ui-cv-keylist')).not.toBeNull());
});

test('header="float": no header row; the language and buttons float; file still picks the language', () => {
  render(<CodeView code={'def f():\n    pass'} file="a.py" header="float" copy />);
  const cv = screen.getByRole('region', { name: 'a.py' });
  expect(cv.querySelector('.ui-cv-head')).toBeNull();
  expect(cv.querySelector('.ui-cv-tools')?.textContent).toContain('Python');
  expect(cv.querySelector('.is-keyword')).not.toBeNull();
});

test('header={false}: nothing above the code, the region is still named by the file', () => {
  render(<CodeView code={'int a;'} file="x.c" header={false} copy />);
  const cv = screen.getByRole('region', { name: 'x.c' });
  expect(cv.querySelector('.ui-cv-head, .ui-cv-tools')).toBeNull();
});

const SESSION = [
  '# The cookie keeps the session; cookies expire after a day.',
  'cookie = read_cookie(req)  # cookie again, and see docs/cookie.md',
  'log("no cookie set")',
  '',
].join('\n');

test('terms: comments and strings only, whole words, first in the file; paths and code are never marked', () => {
  const terms = [{ term: 'cookie', text: '瀏覽器保存的一小段文字。' }];
  const { container, rerender } = render(<CodeView file="s.py" code={SESSION} terms={terms} refHref={(p) => '#' + p} />);
  const marks = () => [...container.querySelectorAll('.ui-cv-term')];
  expect(marks().length).toBe(1);
  expect(marks()[0].closest('[data-n]')?.getAttribute('data-n')).toBe('1');
  expect(marks()[0].closest('.is-comment')).not.toBeNull();
  rerender(<CodeView file="s.py" code={SESSION} terms={terms} termsMark="all" refHref={(p) => '#' + p} />);
  // line 1 comment, line 2 comment (not the identifier, not inside the path), line 3 string; never 「cookies」
  expect(marks().map((m) => m.closest('[data-n]')?.getAttribute('data-n'))).toEqual(['1', '2', '3']);
  expect(marks().every((m) => m.closest('.is-comment, .is-string'))).toBe(true);
  expect(container.querySelector('.ui-cv-ref')?.textContent).toBe('docs/cookie.md');
});

test('terms: a name link at the same spot wins; ← → stop on terms with links, Enter opens, Esc closes and stays', async () => {
  await page.viewport(1280, 800);
  const user = userEvent.setup();
  const code = ['x = emit(1)  # emit sends the cookie', ''].join('\n');
  const terms = [
    { term: 'emit', text: '送出事件。' },
    { term: 'cookie', text: '瀏覽器保存的一小段文字。' },
  ];
  const { container } = render(<CodeView file="s.py" code={code} terms={terms} links={[{ line: 1, text: 'emit' }]} />);
  expect(container.querySelector('.ui-cv-name')?.textContent).toBe('emit');
  // the identifier is the link; the comment's 「emit」 is a term
  expect([...container.querySelectorAll('.ui-cv-term')].map((t) => t.firstChild?.textContent)).toEqual(['emit', 'cookie']);
  const pre = container.querySelector('pre') as HTMLElement;
  pre.focus();
  await user.keyboard('{ArrowRight}');
  expect(document.activeElement?.className).toContain('ui-cv-name');
  await user.keyboard('{ArrowRight}{ArrowRight}');
  const word = document.activeElement as HTMLElement;
  expect(word.classList.contains('ui-cv-term')).toBe(true);
  expect(word.tabIndex).toBe(-1);
  // focus alone does not open it in the code
  expect(document.querySelector('.ui-term-pop')).toBeNull();
  await user.keyboard('{Enter}');
  await waitFor(() => expect(document.querySelector('.ui-term-pop')).not.toBeNull());
  await user.keyboard('{Escape}');
  await waitFor(() => expect(document.querySelector('.ui-term-pop')).toBeNull());
  expect(document.activeElement).toBe(word);
});

const SIX = ['int a = 1;', 'int b = a + 2;', '// a long comment that keeps going', 'return b;', 'x();', 'y();', ''].join('\n');
const selectText = (from: Node, a: number, to: Node, b: number) => {
  const r = document.createRange();
  r.setStart(from, a);
  r.setEnd(to, b);
  const sel = window.getSelection() as Selection;
  sel.removeAllRanges();
  sel.addRange(r);
};
const textOf = (c: HTMLElement, n: number) => {
  const t = c.querySelector(`[data-n="${n}"] .ui-cv-text`) as HTMLElement;
  const w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (w.nextNode()) if (!w.currentNode.parentElement?.closest('.ui-cv-sr')) nodes.push(w.currentNode as Text);
  return nodes;
};

test('onLine: a click on a line reports it; a drag that selected text does not', async () => {
  const onLine = vi.fn();
  const { container } = render(<CodeView code={SIX} onLine={onLine} />);
  const user = userEvent.setup();
  await user.click(container.querySelector('[data-n="2"] .ui-cv-text') as HTMLElement);
  expect(onLine).toHaveBeenLastCalledWith(2, 'click');
  onLine.mockClear();
  const t2 = textOf(container, 2)[0];
  const t3 = textOf(container, 3)[0];
  selectText(t2, 0, t3, 5);
  (container.querySelector('[data-n="3"] .ui-cv-text') as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
  expect(onLine).not.toHaveBeenCalled();
  (window.getSelection() as Selection).removeAllRanges();
});

test('onLine: ↑ ↓ move by line and report it, even without links', async () => {
  const onLine = vi.fn();
  const { container } = render(<CodeView code={SIX} target={3} onLine={onLine} />);
  const user = userEvent.setup();
  (container.querySelector('pre') as HTMLElement).focus();
  await user.keyboard('{ArrowDown}');
  expect(onLine).toHaveBeenLastCalledWith(3, 'key');
  await user.keyboard('{ArrowDown}');
  expect(onLine).toHaveBeenLastCalledWith(4, 'key');
  expect((document.activeElement as HTMLElement).dataset.n).toBe('4');
  await user.keyboard('{End}');
  expect(onLine).toHaveBeenLastCalledWith(6, 'key');
});

test('selected text stays when target changes or focusTarget() is called', () => {
  const ref = React.createRef<CodeViewHandle>();
  const outside = document.createElement('button');
  document.body.append(outside);
  outside.focus();
  const { container, rerender } = render(<CodeView ref={ref} code={SIX} target={1} maxHeight="60px" />);
  const pre = container.querySelector('pre') as HTMLElement;
  selectText(textOf(container, 2)[0], 4, textOf(container, 3)[0], 6);
  const before = pre.scrollTop;
  rerender(<CodeView ref={ref} code={SIX} target={6} maxHeight="60px" />);
  ref.current?.focusTarget();
  expect((window.getSelection() as Selection).toString()).toContain('b = a + 2;');
  expect(document.activeElement).toBe(outside);
  expect(pre.scrollTop).toBe(before);
  (window.getSelection() as Selection).removeAllRanges();
  ref.current?.focusTarget();
  expect((document.activeElement as HTMLElement).dataset.n).toBe('6');
  outside.remove();
});

test('copying several lines gives the code only: no line numbers, no screen-reader text', () => {
  const { container } = render(<CodeView code={SIX} />);
  const pre = container.querySelector('pre') as HTMLElement;
  const last = textOf(container, 4).at(-1) as Text;
  selectText(textOf(container, 2)[0], 4, last, last.length);
  const data = new DataTransfer();
  pre.dispatchEvent(new ClipboardEvent('copy', { bubbles: true, cancelable: true, clipboardData: data }));
  expect(data.getData('text/plain')).toBe(['b = a + 2;', '// a long comment that keeps going', 'return b;'].join('\n'));
  (window.getSelection() as Selection).removeAllRanges();
});

test('peek marks a line apart from the target, without moving focus or the selection; null clears it', () => {
  const outside = document.createElement('button');
  document.body.append(outside);
  outside.focus();
  const { container, rerender } = render(<CodeView code={SIX} target={2} peek={5} />);
  expect(container.querySelector('.is-peek')?.getAttribute('data-n')).toBe('5');
  expect(container.querySelector('.is-target')?.getAttribute('data-n')).toBe('2');
  selectText(textOf(container, 1)[0], 0, textOf(container, 1)[0], 3);
  rerender(<CodeView code={SIX} target={2} peek={4} />);
  expect(container.querySelector('.is-peek')?.getAttribute('data-n')).toBe('4');
  expect((window.getSelection() as Selection).toString()).toBe('int');
  expect(document.activeElement).toBe(outside);
  rerender(<CodeView code={SIX} target={2} peek={null} />);
  expect(container.querySelector('.is-peek')).toBeNull();
  (window.getSelection() as Selection).removeAllRanges();
  outside.remove();
});

const LONG = Array.from({ length: 40 }, (_, i) => `int v${i + 1} = ${i + 1};`).join('\n') + '\n';
const rect = (c: HTMLElement, n: number) => (c.querySelector(`[data-n="${n}"]`) as HTMLElement).getBoundingClientRect();
const viewOf = (box: HTMLElement) => {
  const r = box.getBoundingClientRect();
  return { top: r.top + box.clientTop, bottom: r.top + box.clientTop + box.clientHeight };
};

test('peek range: every line in it is marked; null clears', () => {
  const { container, rerender } = render(<CodeView code={LONG} target={3} peek={{ from: 5, to: 8 }} />);
  expect([...container.querySelectorAll('.is-peek')].map((e) => e.getAttribute('data-n'))).toEqual(['5', '6', '7', '8']);
  rerender(<CodeView code={LONG} target={3} peek={{ from: 8, to: 6 }} />);
  expect([...container.querySelectorAll('.is-peek')].map((e) => e.getAttribute('data-n'))).toEqual(['6', '7', '8']);
  rerender(<CodeView code={LONG} target={3} peek={null} />);
  expect(container.querySelector('.is-peek')).toBeNull();
});

test('peek range that fits: the least scrolling brings all of it into view; none when already in view', () => {
  const { container, rerender } = render(<CodeView code={LONG} maxHeight="200px" />);
  const pre = container.querySelector('pre') as HTMLElement;
  rerender(<CodeView code={LONG} maxHeight="200px" peek={{ from: 14, to: 17 }} />);
  const v = viewOf(pre);
  // Below the view before: its last line now sits at the bottom edge, its first line is in view.
  expect(Math.abs(rect(container, 17).bottom - v.bottom)).toBeLessThan(1.5);
  expect(rect(container, 14).top).toBeGreaterThanOrEqual(v.top);
  const at = pre.scrollTop;
  rerender(<CodeView code={LONG} maxHeight="200px" peek={{ from: 15, to: 16 }} />);
  expect(pre.scrollTop).toBe(at);
  // Above the view: its first line goes to the top edge.
  rerender(<CodeView code={LONG} maxHeight="200px" peek={{ from: 2, to: 4 }} />);
  expect(Math.abs(rect(container, 2).top - viewOf(pre).top)).toBeLessThan(1.5);
});

test('peek range taller than the view: its first line goes to the top', () => {
  const { container, rerender } = render(<CodeView code={LONG} maxHeight="120px" />);
  const pre = container.querySelector('pre') as HTMLElement;
  rerender(<CodeView code={LONG} maxHeight="120px" peek={{ from: 20, to: 32 }} />);
  expect(Math.abs(rect(container, 20).top - viewOf(pre).top)).toBeLessThan(1.5);
});

test('peek range scrolls the box around the code when the code itself does not scroll; focus and selection stay', () => {
  const outside = document.createElement('button');
  document.body.append(outside);
  outside.focus();
  const Frame = ({ peek }: { peek: { from: number; to: number } | null }) => (
    <div data-testid="pane" style={{ height: 160, overflow: 'auto' }}>
      <CodeView code={LONG} peek={peek} />
    </div>
  );
  const { container, rerender } = render(<Frame peek={null} />);
  selectText(textOf(container, 1)[0], 0, textOf(container, 1)[0], 3);
  rerender(<Frame peek={{ from: 30, to: 33 }} />);
  const pane = screen.getByTestId('pane');
  expect(pane.scrollTop).toBeGreaterThan(0);
  expect(Math.abs(rect(container, 33).bottom - viewOf(pane).bottom)).toBeLessThan(1.5);
  expect((window.getSelection() as Selection).toString()).toBe('int');
  expect(document.activeElement).toBe(outside);
  (window.getSelection() as Selection).removeAllRanges();
  outside.remove();
});

test('a CodeView without file or title is a group named by its language, not one more 「原始碼」 landmark', () => {
  render(<CodeView code="x = 1  # 註解" language="py" />);
  expect(screen.queryByRole('region')).toBeNull();
  const group = screen.getByRole('group');
  expect(group.getAttribute('aria-label')).toMatch(/程式碼$/);
  const comment = group.querySelector('.is-comment') as HTMLElement;
  expect(getComputedStyle(comment).fontStyle).toBe('normal');
});

test('codeTheme: the page theme by default; contrast (on the view or on an ancestor) gives deep black in dark, and page opts back out', async () => {
  document.documentElement.setAttribute('data-theme', 'dark');
  try {
    const { container } = render(
      <div>
        <CodeView code="int x = 1;" language="c" />
        <CodeView code="int x = 1;" language="c" codeTheme="contrast" />
        <div data-code-theme="contrast">
          <CodeView code="int x = 1;" language="c" />
          <CodeView code="int x = 1;" language="c" codeTheme="page" />
        </div>
      </div>,
    );
    const bg = [...container.querySelectorAll('.ui-cv')].map((el) => getComputedStyle(el).backgroundColor);
    expect(bg[1]).toBe('rgb(10, 10, 10)');
    expect(bg[2]).toBe('rgb(10, 10, 10)');
    expect(bg[0]).not.toBe(bg[1]);
    expect(bg[3]).toBe(bg[0]);
  } finally {
    document.documentElement.removeAttribute('data-theme');
  }
});

test('without a header nothing hidden from screen readers takes focus, and ? still opens the shortcuts', async () => {
  const user = userEvent.setup();
  const { container } = render(<CodeView code={'npm i\nnpm test'} language="sh" header={false} />);
  expect(container.querySelector('[aria-hidden="true"] :is(button, a, [tabindex]), [aria-hidden="true"]:is(button, [tabindex])')).toBeNull();
  const code = container.querySelector('pre') as HTMLElement;
  await user.tab();
  expect(document.activeElement).toBe(code);
  await user.keyboard('?');
  const panel = await screen.findByRole('dialog', { name: '鍵盤操作' });
  // At the code's top right.
  expect(Math.abs(panel.getBoundingClientRect().right - code.getBoundingClientRect().right)).toBeLessThan(24);
  await user.keyboard('{Escape}');
  await waitFor(() => expect(document.activeElement).toBe(code));
});

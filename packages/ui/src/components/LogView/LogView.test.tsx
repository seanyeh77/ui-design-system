import { afterEach, expect, test, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import * as React from 'react';
import { LogView, type LogLine } from '../../index';
import { LOG_ROW, formatElapsed, stripAnsi } from './LogView';

afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('data-theme');
});

const make = (n: number, from = 0): LogLine[] => Array.from({ length: n }, (_, i) => ({ text: `line ${from + i + 1}`, at: (from + i) * 1000 }));
const frame = () => new Promise((r) => requestAnimationFrame(() => r(null)));
const body = () => screen.getByRole('log');
const atEnd = (el: HTMLElement) => el.scrollHeight - el.scrollTop - el.clientHeight <= 4;

function Live({ initial }: { initial: LogLine[] }) {
  const [lines, setLines] = React.useState(initial);
  return (
    <>
      <LogView label="run_small 的輸出" title="run_small 的輸出" lines={lines} height={200} />
      <button type="button" onClick={() => setLines((ls) => [...ls, ...make(5, ls.length)])}>
        add
      </button>
    </>
  );
}

test('role="log" named by label; the title is in the header; announcements are not made by the region itself', () => {
  render(<LogView label="run_small 的輸出" title="run_small 的輸出" lines={make(3)} />);
  const log = screen.getByRole('log', { name: 'run_small 的輸出' });
  expect(log.getAttribute('aria-live')).toBe('off');
  expect(log.tabIndex).toBe(0);
  expect(document.querySelector('.ui-log-title')?.textContent).toBe('run_small 的輸出');
  expect(screen.getByRole('button', { name: '複製' })).toBeTruthy();
  expect(screen.getByRole('button', { name: '下載' })).toBeTruthy();
});

test('appended lines keep the end in view', async () => {
  const user = userEvent.setup();
  render(<Live initial={make(40)} />);
  await frame();
  const el = body();
  expect(el.scrollTop).toBeGreaterThan(0);
  expect(atEnd(el)).toBe(true);
  await user.click(screen.getByRole('button', { name: 'add' }));
  await user.click(screen.getByRole('button', { name: 'add' }));
  await frame();
  expect(atEnd(el)).toBe(true);
  expect(el.textContent).toContain('line 50');
  expect(screen.queryByRole('button', { name: '回到最新' })).toBeNull();
});

test('scrolling up stops following and shows 回到最新; pressing it goes back to the end and follows again', async () => {
  const user = userEvent.setup();
  render(<Live initial={make(60)} />);
  await frame();
  const el = body();
  el.scrollTop = 0;
  el.dispatchEvent(new Event('scroll'));
  const latest = await screen.findByRole('button', { name: '回到最新' });
  // New lines no longer move the view.
  await user.click(screen.getByRole('button', { name: 'add' }));
  await frame();
  expect(el.scrollTop).toBe(0);
  expect(el.textContent).toContain('line 1');
  await user.click(latest);
  await frame();
  expect(atEnd(el)).toBe(true);
  expect(screen.queryByRole('button', { name: '回到最新' })).toBeNull();
  expect(document.activeElement).toBe(el);
  await user.click(screen.getByRole('button', { name: 'add' }));
  await frame();
  expect(atEnd(el)).toBe(true);
  expect(el.textContent).toContain('line 70');
});

test('scrolling back to the end by hand follows again; End jumps there from the keyboard', async () => {
  const user = userEvent.setup();
  render(<Live initial={make(60)} />);
  await frame();
  const el = body();
  el.focus();
  await user.keyboard('{Home}');
  await frame();
  expect(el.scrollTop).toBe(0);
  await screen.findByRole('button', { name: '回到最新' });
  await user.keyboard('{ArrowDown}');
  await frame();
  expect(el.scrollTop).toBe(LOG_ROW);
  await user.keyboard('{End}');
  await frame();
  expect(atEnd(el)).toBe(true);
  expect(screen.queryByRole('button', { name: '回到最新' })).toBeNull();
  // Scroll up, then down to the end with the wheel or scroll bar.
  el.scrollTop = 100;
  el.dispatchEvent(new Event('scroll'));
  await screen.findByRole('button', { name: '回到最新' });
  el.scrollTop = el.scrollHeight;
  el.dispatchEvent(new Event('scroll'));
  await frame();
  expect(screen.queryByRole('button', { name: '回到最新' })).toBeNull();
});

test('ANSI codes are removed on screen and in the copied text', async () => {
  const user = userEvent.setup();
  const writeText = vi.fn(() => Promise.resolve());
  vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({ writeText } as unknown as Clipboard);
  render(<LogView label="輸出" lines={[{ text: '\u001b[32mPASS\u001b[0m run 2' }, { text: '\u001b[1;31mFAIL\u001b[0m run 3\u001b[K' }]} />);
  const el = body();
  expect(el.textContent).toContain('PASS run 2');
  expect(el.textContent).not.toContain('\u001b');
  expect(el.textContent).not.toContain('[32m');
  await user.click(screen.getByRole('button', { name: '複製' }));
  expect(writeText).toHaveBeenCalledWith('PASS run 2\nFAIL run 3\n');
  expect(await screen.findByRole('button', { name: '已複製' })).toBeTruthy();
});

test('stripAnsi: colors, cursor codes, OSC titles and carriage returns', () => {
  expect(stripAnsi('\u001b[0;1;32mok\u001b[0m')).toBe('ok');
  expect(stripAnsi('\u001b]0;title\u0007done')).toBe('done');
  expect(stripAnsi('progress 10%\rprogress 100%')).toBe('progress 100%');
  expect(stripAnsi('a\tb')).toBe('a\tb');
});

test('download: a .txt with the text without ANSI codes', async () => {
  const user = userEvent.setup();
  let blob: Blob | undefined;
  vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => {
    blob = b as Blob;
    return 'blob:x';
  });
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  const clicks: HTMLAnchorElement[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    clicks.push(this);
  });
  render(<LogView label="輸出" fileName="run_small.txt" lines={[{ text: '\u001b[31mred\u001b[0m' }, { text: 'plain' }]} />);
  await user.click(screen.getByRole('button', { name: '下載' }));
  expect(clicks[0].download).toBe('run_small.txt');
  expect(await blob?.text()).toBe('red\nplain\n');
});

test('a 50 000-line log puts only the rows in view (and a few more) in the page', async () => {
  render(<LogView label="輸出" lines={make(50_000)} height={320} />);
  await frame();
  const rows = document.querySelectorAll('.ui-log-row');
  expect(rows.length).toBeGreaterThan(10);
  expect(rows.length).toBeLessThan(60);
  expect(body().textContent).toContain('line 50000');
  // Every row is one line of a fixed height.
  expect((rows[0] as HTMLElement).offsetHeight).toBe(LOG_ROW);
  const el = body();
  el.scrollTop = 25_000 * LOG_ROW;
  el.dispatchEvent(new Event('scroll'));
  await frame();
  await act(() => frame());
  expect(el.textContent).toContain('line 25001');
  expect(document.querySelectorAll('.ui-log-row').length).toBeLessThan(60);
});

test('error lines: stderr and lines starting with ERROR, ERR, FAIL or Traceback; a custom rule replaces it', () => {
  const lines: LogLine[] = [
    { text: 'ok' },
    { text: 'something', stream: 'stderr' },
    { text: 'ERR: rank 1 mismatch' },
    { text: 'error: undefined reference' },
    { text: 'FAILED test_small' },
    { text: 'Traceback (most recent call last):' },
    { text: 'errata is not an error' },
  ];
  const { unmount } = render(<LogView label="輸出" lines={lines} />);
  const marked = () => [...document.querySelectorAll('.ui-log-row')].map((r) => r.classList.contains('is-error'));
  expect(marked()).toEqual([false, true, true, true, true, true, false]);
  unmount();
  render(<LogView label="輸出" lines={lines} error={(_l, t) => t === 'ok'} />);
  expect(marked()).toEqual([true, false, false, false, false, false, false]);
});

test('the time column: mm:ss, and h:mm:ss from one hour', () => {
  expect(formatElapsed(12_400)).toBe('00:12');
  expect(formatElapsed(754_000)).toBe('12:34');
  expect(formatElapsed(3_723_000)).toBe('1:02:03');
  render(<LogView label="輸出" lines={[{ text: 'a', at: 12_000 }, { text: 'b', at: 3_723_000 }, { text: 'c' }]} />);
  const times = [...document.querySelectorAll('.ui-log-num')].map((t) => t.textContent);
  expect(times).toEqual(['00:12', '1:02:03', '']);
  expect(getComputedStyle(document.querySelector('.ui-log-num') as Element).fontVariantNumeric).toBe('tabular-nums');
});

test('gutter: line numbers when no line has a time; time or line numbers or none on request', () => {
  const { rerender } = render(<LogView label="輸出" lines={[{ text: 'a' }, { text: 'b' }]} />);
  const nums = () => [...document.querySelectorAll('.ui-log-num')].map((t) => t.textContent);
  expect(nums()).toEqual(['1', '2']);
  rerender(
    <LogView
      label="輸出"
      gutter="line"
      lines={[
        { text: 'a', at: 1000 },
        { text: 'b', at: 2000 },
      ]}
    />,
  );
  expect(nums()).toEqual(['1', '2']);
  rerender(
    <LogView
      label="輸出"
      gutter="time"
      lines={[
        { text: 'a', at: 1000 },
        { text: 'b', at: 2000 },
      ]}
    />,
  );
  expect(nums()).toEqual(['00:01', '00:02']);
  rerender(<LogView label="輸出" gutter={false} lines={[{ text: 'a', at: 1000 }]} />);
  expect(document.querySelector('.ui-log-num')).toBeNull();
});

test('reuses CodeView: its frame, header, number column and icon-only buttons', () => {
  render(<LogView label="輸出" title="run_small 的輸出" lines={[{ text: 'a' }]} />);
  const root = document.querySelector('.ui-log') as HTMLElement;
  expect(root.classList.contains('ui-cv')).toBe(true);
  expect(root.querySelector('.ui-cv-head .ui-cv-title')?.textContent).toBe('run_small 的輸出');
  expect(root.querySelector('.ui-cv-num')).toBeTruthy();
  // The header buttons show only their icons; the words are their names.
  for (const name of ['複製', '下載']) expect(screen.getByRole('button', { name }).textContent).toBe('');
});

test('text is plain: a 「# Size」 line, HTML and Markdown stay literal', () => {
  render(<LogView label="輸出" lines={[{ text: '# Size          Latency (us)' }, { text: '<b>bold</b> **x** [a](b)' }]} />);
  const el = body();
  expect(el.querySelector('h1, b, strong, a')).toBeNull();
  const texts = [...el.querySelectorAll('.ui-log-text')].map((t) => t.textContent);
  expect(texts).toEqual(['# Size          Latency (us)', '<b>bold</b> **x** [a](b)']);
});

test('dark in the light theme too; the focus outline shows on the dark ground', async () => {
  document.documentElement.setAttribute('data-theme', 'light');
  const user = userEvent.setup();
  render(<LogView label="輸出" lines={make(3)} />);
  const el = body();
  const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => (c.startsWith('color(') ? Number(v) * 255 : Number(v)));
  const lum = (c: number[]) =>
    c
      .map((v) => v / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a: string, b: string) => {
    const [x, y] = [lum(rgb(a)), lum(rgb(b))];
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  const ground = getComputedStyle(document.querySelector('.ui-log') as Element).backgroundColor;
  expect(lum(rgb(ground))).toBeLessThan(0.05);
  await user.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: '複製' }));
  await user.tab();
  await user.tab();
  expect(document.activeElement).toBe(el);
  const s = getComputedStyle(el);
  expect(s.outlineStyle).toBe('solid');
  expect(s.outlineWidth).toBe('2px');
  expect(ratio(s.outlineColor, ground)).toBeGreaterThanOrEqual(3);
});

test('new lines are announced at most once every 2 s: how many, and the last one', async () => {
  vi.useFakeTimers();
  try {
    const { rerender } = render(<LogView label="輸出" lines={make(2)} />);
    const region = () => document.querySelector('[data-ui-announcer]')?.textContent ?? '';
    rerender(<LogView label="輸出" lines={make(3)} />);
    await act(async () => {
      vi.advanceTimersByTime(100);
    });
    expect(region()).toBe('新增 1 行：line 3');
    rerender(<LogView label="輸出" lines={make(8)} />);
    rerender(<LogView label="輸出" lines={make(14)} />);
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    expect(region()).toBe('新增 1 行：line 3');
    await act(async () => {
      vi.advanceTimersByTime(1100);
    });
    expect(region()).toBe('新增 11 行：line 14');
  } finally {
    vi.useRealTimers();
  }
});

test('wrap: a long line continues on more rows, the time stays on its first row, nothing scrolls sideways', async () => {
  const long = 'ERR: rank 1: mismatch at offset 4096 (expected 0x7f, got 0x00) while comparing the output of run 2 of 3 with the reference';
  const lines = [...Array.from({ length: 30 }, (_, i) => ({ text: `${i} ok`, at: i * 1000 })), { text: long, at: 31_000 }];
  render(
    <div style={{ width: 320 }}>
      <LogView label="輸出" lines={lines} wrap height={200} />
    </div>,
  );
  const el = body();
  await expect.poll(() => el.querySelectorAll('.ui-log-row').length).toBeGreaterThan(0);
  const rows = () => [...el.querySelectorAll<HTMLElement>('.ui-log-row')];
  const lastRow = () => rows().find((r) => r.textContent?.includes('reference'));
  await expect.poll(lastRow).toBeTruthy();
  const last = lastRow() as HTMLElement;
  expect(last.offsetHeight).toBeGreaterThan(40);
  expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth + 1);
  const num = last.querySelector('.ui-log-num') as HTMLElement;
  const text = last.querySelector('.ui-log-text') as HTMLElement;
  expect(Math.abs(num.getBoundingClientRect().top - text.getBoundingClientRect().top)).toBeLessThanOrEqual(1);
  // Following: the wrapped last line is in view to its end.
  await expect.poll(() => Math.round(el.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom)).toBeGreaterThanOrEqual(0);
  // Rows do not overlap.
  const r = rows().map((x) => x.getBoundingClientRect());
  for (let i = 1; i < r.length; i++) expect(r[i].top).toBeGreaterThanOrEqual(r[i - 1].bottom - 0.5);
});

test('wrap keeps the log virtualized', () => {
  const lines = Array.from({ length: 50_000 }, (_, i) => ({ text: `line ${i} `.repeat(i % 7 === 0 ? 12 : 1) }));
  render(
    <div style={{ width: 360 }}>
      <LogView label="輸出" lines={lines} wrap />
    </div>,
  );
  expect(body().querySelectorAll('.ui-log-row').length).toBeLessThan(80);
});

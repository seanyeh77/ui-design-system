import * as React from 'react';
import { afterEach, expect, test } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { Markdown, Section, SectionGroup, SectionGroupToggle } from '../../index';

afterEach(() => {
  localStorage.clear();
  history.replaceState(null, '', location.pathname);
});

test('Section: a heading holding a button with aria-expanded and aria-controls; Enter and Space toggle', async () => {
  const user = userEvent.setup();
  render(
    <Section title="外部指令" summary="29 個指令、4 個 namespace">
      <p>ibv_post_send</p>
    </Section>,
  );
  const heading = screen.getByRole('heading', { level: 3, name: /外部指令/ });
  const btn = screen.getByRole('button', { name: '外部指令 29 個指令、4 個 namespace' });
  expect(heading.contains(btn)).toBe(true);
  expect(btn.getAttribute('aria-expanded')).toBe('false');
  const body = document.getElementById(btn.getAttribute('aria-controls') ?? '');
  expect(body?.textContent).toBe('ibv_post_send');
  btn.focus();
  await user.keyboard('{Enter}');
  expect(btn.getAttribute('aria-expanded')).toBe('true');
  await user.keyboard(' ');
  expect(btn.getAttribute('aria-expanded')).toBe('false');
});

test('Section: closed content stays in the page as hidden="until-found" (not lazy); lazy renders nothing', async () => {
  render(
    <>
      <Section title="A">甲的內容</Section>
      <Section title="B" lazy>
        乙的內容
      </Section>
    </>,
  );
  await waitFor(() => expect(screen.getByText('甲的內容').closest('.ui-sec-in')?.getAttribute('hidden')).toBe('until-found'));
  expect(screen.queryByText('乙的內容')).toBeNull();
  await userEvent.setup().click(screen.getByRole('button', { name: 'B' }));
  expect(screen.getByText('乙的內容')).toBeTruthy();
});

test('Section: the browser find (beforematch) opens it', async () => {
  render(<Section title="A">甲的內容</Section>);
  const inner = screen.getByText('甲的內容').closest('.ui-sec-in') as HTMLElement;
  await waitFor(() => expect(inner.getAttribute('hidden')).toBe('until-found'));
  inner.dispatchEvent(new Event('beforematch'));
  await waitFor(() => expect(screen.getByRole('button', { name: 'A' }).getAttribute('aria-expanded')).toBe('true'));
});

test('Section: controlled open and onOpenChange', async () => {
  const seen: boolean[] = [];
  function Demo() {
    const [open, setOpen] = React.useState(true);
    return (
      <Section
        title="元件"
        open={open}
        onOpenChange={(v) => {
          seen.push(v);
          setOpen(v);
        }}
      >
        內容
      </Section>
    );
  }
  render(<Demo />);
  const btn = screen.getByRole('button', { name: '元件' });
  expect(btn.getAttribute('aria-expanded')).toBe('true');
  await userEvent.setup().click(btn);
  expect(seen).toEqual([false]);
  expect(btn.getAttribute('aria-expanded')).toBe('false');
});

test('Section: the address hash opens it; storageKey remembers; blocked storage still works', async () => {
  history.replaceState(null, '', '#ext');
  const { unmount } = render(
    <Section id="ext" title="外部指令" storageKey="t-ext">
      內容
    </Section>,
  );
  await waitFor(() => expect(screen.getByRole('button', { name: '外部指令' }).getAttribute('aria-expanded')).toBe('true'));
  expect(localStorage.getItem('ui-section:t-ext')).toBe('1');
  unmount();
  history.replaceState(null, '', location.pathname);
  render(
    <Section title="外部指令" storageKey="t-ext">
      內容
    </Section>,
  );
  expect(screen.getByRole('button', { name: '外部指令' }).getAttribute('aria-expanded')).toBe('true');
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = () => {
    throw new Error('blocked');
  };
  try {
    await userEvent.setup().click(screen.getByRole('button', { name: '外部指令' }));
    expect(screen.getByRole('button', { name: '外部指令' }).getAttribute('aria-expanded')).toBe('false');
  } finally {
    Storage.prototype.setItem = set;
  }
});

test('SectionGroup (GB): one icon button, 「全部展開」 while any section is closed, then 「全部收合」', async () => {
  const user = userEvent.setup();
  render(
    <SectionGroup>
      <Section title="元件" defaultOpen>
        一
      </Section>
      <Section title="外部指令">二</Section>
      <Section title="設定">三</Section>
    </SectionGroup>,
  );
  const names = ['元件', '外部指令', '設定'];
  const expand = screen.getByRole('button', { name: '全部展開' });
  expect(expand.textContent).toBe('');
  expect(expand.querySelector('svg')).not.toBeNull();
  expect(screen.queryByRole('button', { name: '全部收合' })).toBeNull();
  await user.click(expand);
  for (const n of names) expect(screen.getByRole('button', { name: n }).getAttribute('aria-expanded')).toBe('true');
  const collapse = await screen.findByRole('button', { name: '全部收合' });
  await user.click(collapse);
  for (const n of names) expect(screen.getByRole('button', { name: n }).getAttribute('aria-expanded')).toBe('false');
  await screen.findByRole('button', { name: '全部展開' });
});

test('SectionGroup bar={false}: no row of its own; SectionGroupToggle goes where the page puts it', async () => {
  const { container } = render(
    <SectionGroup bar={false}>
      <div className="card-head">
        概觀 <SectionGroupToggle />
      </div>
      <Section title="元件">一</Section>
    </SectionGroup>,
  );
  expect(container.querySelector('.ui-sec-bar')).toBeNull();
  const toggle = screen.getByRole('button', { name: '全部展開' });
  expect(toggle.closest('.card-head')).not.toBeNull();
  await userEvent.setup().click(toggle);
  expect(screen.getByRole('button', { name: '元件' }).getAttribute('aria-expanded')).toBe('true');
});

test('Section actions: outside the title button, before the caret; clicking them does not toggle; the summary is under the title', async () => {
  let copied = 0;
  const { container } = render(
    <div style={{ width: 700 }}>
      <Section
        title="外部指令"
        summary="29 個指令、4 個 namespace、3 個沒有逾時"
        actions={
          <button type="button" onClick={() => copied++}>
            複製
          </button>
        }
      >
        內容
      </Section>
    </div>,
  );
  const toggle = screen.getByRole('button', { name: '外部指令 29 個指令、4 個 namespace、3 個沒有逾時' });
  const copy = screen.getByRole('button', { name: '複製' });
  expect(toggle.contains(copy)).toBe(false);
  await userEvent.setup().click(copy);
  expect(copied).toBe(1);
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  const title = container.querySelector('.ui-sec-title') as HTMLElement;
  const sum = container.querySelector('.ui-sec-sum') as HTMLElement;
  expect(sum.getBoundingClientRect().top).toBeGreaterThanOrEqual(title.getBoundingClientRect().bottom - 1);
  // The caret stays at the right edge, after the actions, and the summary ends before them.
  const caret = container.querySelector('.ui-sec-caret') as Element;
  expect(caret.getBoundingClientRect().left).toBeGreaterThanOrEqual(copy.getBoundingClientRect().right);
  expect(sum.getBoundingClientRect().right).toBeLessThanOrEqual(copy.getBoundingClientRect().left);
});

test('Section: the open header stays at the top while its content scrolls; closing it there goes back to its start', async () => {
  const { container } = render(
    <div data-testid="scroll" style={{ height: 400, overflow: 'auto' }}>
      <SectionGroup>
        <Section title="長" defaultOpen>
          <div style={{ height: 2000 }}>內容</div>
        </Section>
        <Section title="下一段">二</Section>
        <div style={{ height: 1000 }} />
      </SectionGroup>
    </div>,
  );
  const box = screen.getByTestId('scroll');
  const row = container.querySelector('.ui-sec-row') as HTMLElement;
  box.scrollTop = 900;
  await waitFor(() => expect(Math.round(row.getBoundingClientRect().top - box.getBoundingClientRect().top)).toBe(0));
  await userEvent.setup().click(screen.getByRole('button', { name: '長' }));
  await waitFor(() => expect(box.scrollTop).toBeLessThan(120));
});

const LONG = Array.from({ length: 30 }, (_, i) => `第 ${i + 1} 段的內容。`).join('\n\n');

test('Section: long Markdown starts shortened with a button; short Markdown and excerpt={false} are whole', async () => {
  const { container } = render(
    <>
      <Section title="長" defaultOpen>
        <Markdown>{LONG}</Markdown>
      </Section>
      <Section title="短" defaultOpen>
        <Markdown>一行。</Markdown>
      </Section>
      <Section title="全文" defaultOpen>
        <Markdown excerpt={false}>{LONG}</Markdown>
      </Section>
    </>,
  );
  const more = await screen.findByRole('button', { name: /^顯示全文/ });
  expect(screen.getAllByRole('button', { name: /^顯示全文/ })).toHaveLength(1);
  const box = container.querySelector('.ui-clamp') as HTMLElement;
  expect(box.clientHeight).toBe(248);
  await userEvent.setup().click(more);
  expect(box.clientHeight).toBeGreaterThan(600);
  await userEvent.setup().click(screen.getByRole('button', { name: '收合' }));
  expect(box.clientHeight).toBe(248);
});

test('Shortened content: find in page (a scroll inside it) and focus in the hidden part show everything', async () => {
  for (const reach of [(box: HTMLElement) => (box.scrollTop = 300), (box: HTMLElement) => (box.querySelector('a:last-of-type') as HTMLElement).focus()]) {
    const { container, unmount } = render(<Markdown excerpt>{LONG + '\n\n[最後](https://example.com)'}</Markdown>);
    await screen.findByRole('button', { name: /^顯示全文/ });
    const box = container.querySelector('.ui-clamp') as HTMLElement;
    reach(box);
    await waitFor(() => expect(box.clientHeight).toBeGreaterThan(600));
    unmount();
  }
});

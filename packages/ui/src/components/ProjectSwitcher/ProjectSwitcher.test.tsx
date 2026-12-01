import * as React from 'react';
import { beforeAll, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from '@testing-library/react';
import { ProjectSwitcher } from '../../index';

// Wider than a phone: phones show the dot alone, without the status words.
beforeAll(() => page.viewport(1280, 800));

const must = <T,>(x: T | null | undefined): T => {
  if (x == null) throw new Error('not rendered');
  return x;
};

// The right edge of the name, the drawn dot between name and status, and the status words after it.
const edges = (chip: HTMLElement) => {
  const name = must(chip.querySelector<HTMLElement>('.ui-projsw-name'));
  const status = must(chip.querySelector<HTMLElement>('.ui-projsw-status'));
  const dot = must(status.querySelector<HTMLElement>('.ui-sepdot'));
  const words = must(status.lastChild);
  const r = document.createRange();
  r.selectNodeContents(words);
  return { name: name.getBoundingClientRect().right, dot: dot.getBoundingClientRect(), words: r.getBoundingClientRect() };
};

test.each([
  ['static, default status label', {}],
  ['static, own status label', { statusLabel: '快照 a085bc3' }],
  ['menu', { options: [{ id: 'audio-demo', label: 'audio-demo' }], value: 'audio-demo', onChange: () => {} }],
])('「專案，狀態」: a drawn dot with room on each side, a comma in the text (%s)', (_, extra) => {
  const { container } = render(
    <div style={{ width: 600 }}>
      <ProjectSwitcher project="audio-demo" status="live" {...extra} />
    </div>,
  );
  const chip = must(container.querySelector<HTMLElement>('.ui-projsw'));
  const stText = 'statusLabel' in extra ? extra.statusLabel : '即時';
  expect(chip.querySelector('.ui-projsw-text')?.textContent).toBe(`audio-demo，${stText}`);
  expect(chip.getAttribute('title')).toBe(`audio-demo，${stText}`);
  // The dot is drawn (the comma is visually hidden) and touches neither the name nor the status words.
  const e = edges(chip);
  expect(e.dot.width).toBeGreaterThan(1);
  expect(e.dot.left - e.name).toBeGreaterThan(1);
  expect(e.words.left - e.dot.right).toBeGreaterThan(1);
});

test('a name shorter than 3em keeps its own width: no gap before the dot', () => {
  const { container } = render(
    <div style={{ width: 600 }}>
      <ProjectSwitcher project="web" status="stale" statusLabel="production" />
    </div>,
  );
  const name = must(container.querySelector<HTMLElement>('.ui-projsw-name'));
  const r = document.createRange();
  r.selectNodeContents(name);
  expect(Math.abs(name.getBoundingClientRect().width - r.getBoundingClientRect().width)).toBeLessThan(1);
});

test('short of room the status words go whole, then the name alone is cut: never 「web-a… ..」', () => {
  for (const width of [150, 110]) {
    const { container, unmount } = render(
      <div style={{ width, display: 'flex' }}>
        <ProjectSwitcher project="web-app-production" status="live" />
      </div>,
    );
    const text = must(container.querySelector<HTMLElement>('.ui-projsw-text'));
    const status = must(container.querySelector<HTMLElement>('.ui-projsw-status'));
    const name = must(container.querySelector<HTMLElement>('.ui-projsw-name'));
    // The status sits on the cut-off second line, below the box.
    expect(status.getBoundingClientRect().top).toBeGreaterThanOrEqual(text.getBoundingClientRect().bottom);
    expect(name.scrollWidth).toBeGreaterThan(name.clientWidth);
    expect(container.querySelector('.ui-projsw-mark .ui-badge')).not.toBeNull();
    unmount();
  }
});

test('with room, the name and the status sit on the one line', () => {
  const { container } = render(
    <div style={{ width: 600, display: 'flex' }}>
      <ProjectSwitcher project="web-app" status="stale" />
    </div>,
  );
  const text = must(container.querySelector<HTMLElement>('.ui-projsw-text'));
  const status = must(container.querySelector<HTMLElement>('.ui-projsw-status'));
  expect(status.getBoundingClientRect().top).toBe(text.getBoundingClientRect().top);
});

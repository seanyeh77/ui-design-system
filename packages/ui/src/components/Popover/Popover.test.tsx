import { expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Button, IconButton, Popover } from '../../index';

test('iconOnly: a square trigger named by its label, 40 px or 32 px small; a count widens it and is read', () => {
  render(
    <>
      <Popover label="說明" icon="info" iconOnly>
        內容
      </Popover>
      <Popover label="圖例" icon="info" iconOnly size="small">
        內容
      </Popover>
      <Popover label="篩選" icon="funnel" iconOnly size="small" count={2} unit="個條件">
        內容
      </Popover>
    </>,
  );
  const size = (name: string | RegExp) => {
    const r = screen.getByRole('button', { name }).getBoundingClientRect();
    return [r.width, r.height];
  };
  expect(size('說明')).toEqual([40, 40]);
  expect(size('圖例')).toEqual([32, 32]);
  const [w, h] = size(/篩選.*2.*個條件/);
  expect(h).toBe(32);
  expect(w).toBeGreaterThan(40);
});

test('a small Button is as high as a quiet IconButton', () => {
  render(
    <>
      <Button size="small">匯出</Button>
      <IconButton variant="quiet" icon="dots-three" label="更多" />
    </>,
  );
  const [a, b] = screen.getAllByRole('button').map((e) => e.getBoundingClientRect().height);
  expect(a).toBe(32);
  expect(b).toBe(32);
});

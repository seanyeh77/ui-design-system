// Dates in another time zone than the browser's: setTimeZone, and 'YYYY-MM-DD' strings that must never move a day.
// Runs in jsdom: Node follows a change of process.env.TZ at once (Date and Intl), which a Playwright page cannot do
// (its time zone is fixed per context). The other tests run in Asia/Taipei (vitest.config.ts).
import * as React from 'react';
import { afterAll, afterEach, expect, test } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import * as UI from './index';
import { sameDay } from './format';

const browserZone = async (zone: string) => {
  process.env.TZ = zone;
};

afterEach(() => UI.setTimeZone(undefined));
afterAll(() => browserZone('Asia/Taipei'));
afterEach(() => cleanup());

test('a browser in UTC−8: 2026-11-30 and 23:30 Taipei time both show as 2026/11/30 with setTimeZone("Asia/Taipei")', async () => {
  await browserZone('America/Los_Angeles');
  expect(new Date(2026, 10, 30).getTimezoneOffset()).toBe(480);
  UI.setTimeZone('Asia/Taipei');
  expect(UI.format.date('2026-11-30')).toBe('2026/11/30（一）');
  expect(UI.format.date('2026-11-30T23:30+08:00')).toBe('2026/11/30（一）');
  expect(UI.format.dateTime('2026-11-30T23:30+08:00')).toBe('2026/11/30（一）23:30');
  expect(UI.format.relative(new Date('2026-11-30T23:30+08:00'), new Date('2026-12-01T00:10+08:00'))).toBe('40 分鐘前');
  // Past midnight in Taipei, still the evening before in the browser: 「昨天」 counts Taipei's days.
  expect(UI.format.relative(new Date('2026-11-30T22:00+08:00'), new Date('2026-12-01T09:00+08:00'))).toBe('昨天');
});

test('a date-only string is that day in any browser time zone, with or without setTimeZone', async () => {
  for (const zone of ['America/Los_Angeles', 'Pacific/Kiritimati', 'UTC']) {
    await browserZone(zone);
    UI.setTimeZone(undefined);
    expect(UI.format.date('2026-11-30', { weekday: false }), zone).toBe('2026/11/30');
    UI.setTimeZone('Asia/Taipei');
    expect(UI.format.date('2026-11-30', { weekday: false }), zone).toBe('2026/11/30');
  }
});

test('DataTable: a date column of 2026-11-30 strings shows 2026/11/30 in a UTC−8 browser, and <time> says 2026-11-30', async () => {
  await browserZone('America/Los_Angeles');
  const { container } = render(
    <UI.DataTable
      label="交易"
      urlSync={false}
      rows={[{ id: 1, name: '咖啡', day: '2026-11-30', at: '2026-11-30T23:30+08:00' }]}
      columns={[
        { key: 'name', label: '名稱' },
        { key: 'day', label: '日期', format: 'date' },
      ]}
    />,
  );
  const t = container.querySelector('.ui-dt-body time') as HTMLTimeElement;
  expect(t.textContent).toBe('2026/11/30（一）');
  expect(t.dateTime).toBe('2026-11-30');
});

test('RelativeTime and DataTable dateTime follow setTimeZone', async () => {
  await browserZone('America/Los_Angeles');
  UI.setTimeZone('Asia/Taipei');
  const { container } = render(
    <UI.DataTable
      label="交易"
      urlSync={false}
      rows={[{ id: 1, name: '咖啡', at: '2026-11-30T23:30+08:00' }]}
      columns={[
        { key: 'name', label: '名稱' },
        { key: 'at', label: '時間', format: 'dateTime' },
      ]}
    />,
  );
  expect(container.querySelector('.ui-dt-body time')?.textContent).toBe('2026/11/30（一）23:30');
});

test('Calendar and DatePicker with setTimeZone in a browser a day ahead (UTC+14): the picked day stays the 30th', async () => {
  await browserZone('Pacific/Kiritimati');
  UI.setTimeZone('Asia/Taipei');
  const day = UI.toDate('2026-11-30') as Date;
  const { container } = render(
    <>
      <UI.Calendar month={day} dayState={(d) => (sameDay(d, day) ? { selected: true } : undefined)} />
      <UI.DatePicker label="日期" name="d" value={day} onChange={() => {}} />
    </>,
  );
  expect(container.querySelector('.ui-cal-day.is-sel')?.textContent).toBe('30');
  // November 2026 starts on a Sunday: no blank cell before the 1st (weeks start on Sunday in zh-TW).
  expect(container.querySelector('.ui-cal-day')?.textContent).toBe('1');
  expect((container.querySelector('input[name="d"]') as HTMLInputElement).value).toBe('2026-11-30');
  expect((container.querySelector('.ui-field input:not([type=hidden])') as HTMLInputElement).value).toBe('2026/11/30');
});

test('setTimeZone rejects a name that is not a time zone, with the fix in the message', () => {
  expect(() => UI.setTimeZone('Taipei')).toThrow(/Asia\/Taipei/);
});

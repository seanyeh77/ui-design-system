import * as UI from '../../index';

export const dsCard = { group: 'Data', height: 160 };

const MIN = 60000;
const now = Date.now();
// Ages under an hour only: the texts do not depend on the day or the hour the page is opened.
const rows: [string, number][] = [
  ['剛才', 20000],
  ['分鐘', 5 * MIN],
  ['半小時', 30 * MIN],
];

export default function Preview() {
  return (
    <dl style={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '8px 24px', margin: 0 }}>
      {rows.map((r) => [
        <dt key={r[0] + 't'} style={{ color: 'var(--ink-muted)' }}>
          {r[0]}
        </dt>,
        <dd key={r[0] + 'd'} style={{ margin: 0 }}>
          <UI.RelativeTime value={now - r[1]} />
        </dd>,
      ])}
    </dl>
  );
}

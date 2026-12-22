import * as UI from '../../index';

export const dsCard = { group: 'Feedback', height: 150 };

export default function Preview() {
  return (
    <div className="ui-stack">
      {[
        ['32%', '18%'],
        ['44%', '14%'],
        ['26%', '20%'],
        ['38%', '16%'],
      ].map((w, i) => (
        <div key={i} style={{ display: 'flex', gap: 16 }}>
          <UI.Skeleton width={w[0]} />
          <UI.Skeleton width={w[1]} />
          <UI.Skeleton width="12%" />
        </div>
      ))}
    </div>
  );
}

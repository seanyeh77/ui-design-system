import * as React from 'react';
import * as UI from '../../index';
import Preview, { OUTPUT, LINES } from './LogView.preview';

export default { title: 'Data/LogView', component: UI.LogView };

export const Default = { render: () => <Preview /> };

/** Output arriving every 0.4 s. Scroll up to stop following: 「回到最新」 jumps back to the end. */
export const Streaming = {
  render: function Render() {
    const [lines, setLines] = React.useState<UI.LogLine[]>(LINES.slice(0, 4));
    React.useEffect(() => {
      const t = setInterval(() => {
        setLines((ls) => [...ls, { text: OUTPUT[ls.length % OUTPUT.length], at: ls.length * 850 }]);
      }, 400);
      return () => clearInterval(t);
    }, []);
    return <UI.LogView label="build 的輸出" title="build 的輸出" lines={lines} height={240} />;
  },
};
const BIG: UI.LogLine[] = Array.from({ length: 100_000 }, (_, i) => ({ text: `step ${i + 1}: residual ${(i * 7919) % 100000} ppm`, at: i * 40 }));

/** 100 000 lines, past an hour: only the rows in view are in the page. */
export const HundredThousandLines = {
  render: () => <UI.LogView label="solver 的輸出" title="solver 的輸出" lines={BIG} />,
};

/** No output yet. */
export const Empty = {
  render: () => <UI.LogView label="report 的輸出" title="report 的輸出" lines={[]} height={120} />,
};

/** wrap: in a narrow place (a Drawer), long lines continue on more rows; the time stays on the first row. */
export const Wrapped = {
  render: () => (
    <div style={{ maxWidth: 360 }}>
      <UI.LogView
        label="compare_output 的輸出"
        title="compare_output 的輸出"
        wrap
        height={240}
        lines={[
          { text: 'diff expected.txt actual.txt', at: 1200 },
          { text: '3c3', at: 1300 },
          { text: 'ERR: rank 1: mismatch at offset 4096 (expected 0x7f, got 0x00) while comparing the output of run 2 of 3', at: 2100, stream: 'stderr' },
          { text: 'FAILED compare_output: 1 of 128 values differ', at: 2200, stream: 'stderr' },
        ]}
      />
    </div>
  ),
};

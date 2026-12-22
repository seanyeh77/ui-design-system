import * as UI from '../../index';

export const dsCard = { group: 'Data', height: 360 };

export const OUTPUT = [
  'mpicc -O3 -o osu_latency osu_latency.c',
  'build ok (2.1 s)',
  'srun -N 2 --ntasks-per-node=1 ./osu_latency',
  '# OSU MPI Latency Test v7.3',
  '# Size          Latency (us)',
  '0                       1.12',
  '1                       1.15',
  '2                       1.14',
  '4                       1.16',
  '8                       1.18',
  '16                      1.21',
  'ERR: rank 1: mismatch at offset 4096 (expected 0x7f, got 0x00)',
  '32                      1.26',
  '64                      1.34',
  '\u001b[32mPASS\u001b[0m run 2 of 3',
  '128                     1.49',
  '256                     1.88',
];
export const LINES: UI.LogLine[] = OUTPUT.map((text, i) => ({ text, at: 1200 + i * 850, stream: text.startsWith('ERR') ? 'stderr' : 'stdout' }));

export default function Preview() {
  return (
    <div style={{ padding: 20, maxWidth: 720 }}>
      <UI.LogView label="run_small 的輸出" title="run_small 的輸出" lines={LINES} height={260} fileName="run_small.txt" />
    </div>
  );
}

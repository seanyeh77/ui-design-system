/** The sum of amounts as a person adds them: 81765.26 + 1719.65 + 46366.59 is 129851.5, not 129851.49999999999, which
 *  would round to one dollar less. The error of each step is carried along (Neumaier), and what is left past
 *  the 15th digit of the largest amount goes, so 0.3 − 0.1 − 0.2 is 0. */
export function sumOf(values: readonly number[]): number {
  let sum = 0;
  let lost = 0;
  let most = 0;
  for (const v of values) {
    const next = sum + v;
    lost += Math.abs(sum) >= Math.abs(v) ? sum - next + v : v - next + sum;
    sum = next;
    most = Math.max(most, Math.abs(v), Math.abs(sum));
  }
  if (!Number.isFinite(sum) || most === 0) return sum;
  const places = Math.min(100, Math.max(0, 14 - Math.floor(Math.log10(most))));
  // + 0: a −0 would be written with its sign.
  return Number((sum + lost).toFixed(places)) + 0;
}

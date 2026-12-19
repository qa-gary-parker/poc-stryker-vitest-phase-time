export function mergeIntervals(intervals: [number, number][]): [number, number][] {
  const sorted = intervals.map(([s, e]): [number, number] => [s, e]).sort((x, y) => x[0] - y[0]);
  const out: [number, number][] = [];
  for (const iv of sorted) {
    const last = out[out.length - 1];
    if (last && iv[0] <= last[1]) last[1] = Math.max(last[1], iv[1]);
    else out.push(iv);
  }
  return out;
}

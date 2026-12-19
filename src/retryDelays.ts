export function retryDelays(attempts: number, baseMs: number, capMs: number): number[] {
  if (!Number.isInteger(attempts) || attempts < 0) {
    throw new RangeError(`attempts must be a non-negative integer, got ${attempts}`);
  }
  const out: number[] = [];
  for (let i = 0; i < attempts; i++) out.push(Math.min(baseMs * 2 ** i, capMs));
  return out;
}

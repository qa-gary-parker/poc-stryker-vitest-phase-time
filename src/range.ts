export function range(start: number, end: number, step = 1): number[] {
  if (step === 0) throw new RangeError('step must not be 0');
  if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(step)) {
    throw new RangeError('start, end and step must be finite numbers');
  }
  const count = Math.max(0, Math.ceil((end - start) / step));
  const out: number[] = new Array(count);
  // Multiply rather than accumulate, so floating-point error does not build up.
  for (let i = 0; i < count; i++) out[i] = start + i * step;
  return out;
}

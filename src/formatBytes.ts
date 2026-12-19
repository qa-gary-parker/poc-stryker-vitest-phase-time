const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];

export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    throw new RangeError(`bytes must be a finite, non-negative number, got ${bytes}`);
  }
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 100) {
    throw new RangeError('decimals must be an integer between 0 and 100');
  }
  let unit = 0;
  let value = bytes;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit++;
  }
  // Rounding can push a value to 1024 (e.g. 1023.99 KB); move up a unit.
  if (Number(value.toFixed(decimals)) >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit++;
  }
  // Number() drops trailing zeros: 1024 -> "1 KB", 1536 -> "1.5 KB".
  return `${Number(value.toFixed(decimals))} ${UNITS[unit]}`;
}

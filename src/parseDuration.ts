const MS: Record<string, number> = { ms: 1, s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };

export function parseDuration(text: string): number {
  if (typeof text !== 'string' || !/^\s*(?:\d+(?:ms|s|m|h|d)\s*)+$/.test(text)) {
    throw new SyntaxError(`Invalid duration: ${JSON.stringify(text)}`);
  }
  let total = 0;
  for (const [, n, unit] of text.matchAll(/(\d+)(ms|s|m|h|d)/g)) total += Number(n) * MS[unit];
  return total;
}

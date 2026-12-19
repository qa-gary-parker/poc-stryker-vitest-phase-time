import { describe, expect, it } from 'vitest';
import { formatBytes, parseDuration, slugify, wrapText } from '../src/index.js';

describe('wrapText', () => {
  it('wraps at spaces', () => {
    expect(wrapText('the quick brown fox', 10)).toEqual(['the quick', 'brown fox']);
  });
  it('allows a line of exactly width characters', () => {
    expect(wrapText('abc def', 7)).toEqual(['abc def']);
    expect(wrapText('abc def', 6)).toEqual(['abc', 'def']);
  });
  it('never exceeds width', () => {
    const lines = wrapText('a bb ccc dddd eeeee ffffff ggggggg', 6);
    for (const l of lines) expect(l.length).toBeLessThanOrEqual(6);
    expect(lines.join(' ').replace(/\s/g, '')).toBe('abbcccddddeeeeeffffffggggggg');
  });
  it('splits a word longer than width', () => {
    expect(wrapText('abcdefghij', 4)).toEqual(['abcd', 'efgh', 'ij']);
  });
  it('starts a long word on a new line and continues after its remainder', () => {
    expect(wrapText('hi abcdefgh yo', 5)).toEqual(['hi', 'abcde', 'fgh', 'yo']);
    expect(wrapText('hi abcdefg y', 5)).toEqual(['hi', 'abcde', 'fg y']);
  });
  it('handles width 1', () => {
    expect(wrapText('ab c', 1)).toEqual(['a', 'b', 'c']);
  });
  it('collapses repeated and surrounding whitespace', () => {
    expect(wrapText('  a   b  ', 10)).toEqual(['a b']);
  });
  it('returns [] for empty or blank text', () => {
    expect(wrapText('', 5)).toEqual([]);
    expect(wrapText('   ', 5)).toEqual([]);
  });
  it.each([0, -3, NaN])('throws RangeError for width %s', (w) => {
    expect(() => wrapText('abc', w)).toThrow(RangeError);
  });
});

describe('slugify', () => {
  it('lower-cases and hyphenates words', () => {
    expect(slugify('Hello World')).toBe('hello-world');
  });
  it('removes accents', () => {
    expect(slugify('Crème Brûlée à la façon')).toBe('creme-brulee-a-la-facon');
  });
  it('collapses runs of separators and punctuation into one hyphen', () => {
    expect(slugify('a  --  b__c!!d')).toBe('a-b-c-d');
  });
  it('has no hyphen at either end', () => {
    expect(slugify('  --Hello, World!--  ')).toBe('hello-world');
  });
  it('keeps digits', () => {
    expect(slugify('Top 10 of 2024')).toBe('top-10-of-2024');
  });
  it('returns "" when nothing is left', () => {
    expect(slugify('')).toBe('');
    expect(slugify('!!! ???')).toBe('');
  });
  it('is idempotent', () => {
    const s = slugify('  Ünï Cödé -- Test ');
    expect(slugify(s)).toBe(s);
  });
});

describe('formatBytes', () => {
  it('formats bytes without decimals', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1023)).toBe('1023 B');
  });
  it('uses base 1024', () => {
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(1024 ** 2)).toBe('1 MB');
    expect(formatBytes(1024 ** 3)).toBe('1 GB');
    expect(formatBytes(1024 ** 4)).toBe('1 TB');
  });
  it('stays in TB for larger values', () => {
    expect(formatBytes(1024 ** 5)).toBe('1024 TB');
  });
  it('respects decimals', () => {
    expect(formatBytes(1234567, 0)).toBe('1 MB');
    expect(formatBytes(1234567, 2)).toBe('1.18 MB');
    expect(formatBytes(1234567, 3)).toBe('1.177 MB');
  });
  it('moves up a unit when rounding reaches 1024', () => {
    expect(formatBytes(1024 * 1024 - 1)).toBe('1 MB');
  });
  it('throws RangeError on negative or non-finite counts', () => {
    for (const n of [-1, NaN, Infinity, -Infinity]) {
      expect(() => formatBytes(n)).toThrow(RangeError);
    }
  });
  it('throws RangeError on invalid decimals', () => {
    expect(() => formatBytes(10, -1)).toThrow(RangeError);
    expect(() => formatBytes(10, 1.5)).toThrow(RangeError);
  });
});

describe('parseDuration', () => {
  it('parses each unit', () => {
    expect(parseDuration('500ms')).toBe(500);
    expect(parseDuration('45s')).toBe(45_000);
    expect(parseDuration('2m')).toBe(120_000);
    expect(parseDuration('3h')).toBe(10_800_000);
    expect(parseDuration('1d')).toBe(86_400_000);
  });
  it('parses compound durations', () => {
    expect(parseDuration('1h30m')).toBe(5_400_000);
    expect(parseDuration('2d 4h')).toBe(2 * 86_400_000 + 4 * 3_600_000);
    expect(parseDuration('1m30s500ms')).toBe(90_500);
  });
  it('distinguishes m from ms', () => {
    expect(parseDuration('1m')).toBe(60_000);
    expect(parseDuration('1ms')).toBe(1);
  });
  it('accepts 0 and surrounding whitespace', () => {
    expect(parseDuration('0s')).toBe(0);
    expect(parseDuration('  5s ')).toBe(5000);
  });
  it.each(['', '   ', 'abc', '10', 's', '5x', '1h 30', '1.5h', '-5s', '5 s', '1h,30m', '1h30m!', 'h1'])(
    'throws SyntaxError for %j',
    (input) => {
      expect(() => parseDuration(input)).toThrow(SyntaxError);
    },
  );
  it('throws SyntaxError for non-string input', () => {
    expect(() => parseDuration(undefined as unknown as string)).toThrow(SyntaxError);
  });
});

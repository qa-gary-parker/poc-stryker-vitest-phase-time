import { describe, expect, it } from 'vitest';
import { binarySearch, chunk, dedupeBy, mergeIntervals, range } from '../src/index.js';

describe('chunk', () => {
  it('splits into equal chunks', () => {
    expect(chunk([1, 2, 3, 4], 2)).toEqual([[1, 2], [3, 4]]);
  });
  it('leaves a shorter last chunk', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
  it('returns one chunk when size exceeds length', () => {
    expect(chunk([1, 2], 10)).toEqual([[1, 2]]);
  });
  it('returns [] for an empty array', () => {
    expect(chunk([], 3)).toEqual([]);
  });
  it('does not change the input', () => {
    const input = [1, 2, 3];
    chunk(input, 2);
    expect(input).toEqual([1, 2, 3]);
  });
  it.each([0, -1, 1.5, NaN, Infinity])('throws RangeError for size %s', (size) => {
    expect(() => chunk([1], size)).toThrow(RangeError);
  });
});

describe('range', () => {
  it('excludes the end', () => {
    expect(range(0, 5)).toEqual([0, 1, 2, 3, 4]);
  });
  it('supports a step', () => {
    expect(range(0, 10, 3)).toEqual([0, 3, 6, 9]);
  });
  it('counts down with a negative step', () => {
    expect(range(5, 0, -2)).toEqual([5, 3, 1]);
    expect(range(3, 0, -1)).toEqual([3, 2, 1]);
  });
  it('returns [] when start equals end', () => {
    expect(range(2, 2)).toEqual([]);
  });
  it('returns [] when the step points away from end', () => {
    expect(range(0, 5, -1)).toEqual([]);
    expect(range(5, 0, 1)).toEqual([]);
  });
  it('handles fractional steps without drift', () => {
    const r = range(0, 1, 0.1);
    expect(r).toHaveLength(10);
    expect(r[9]).toBeCloseTo(0.9, 10);
  });
  it('handles negative starts', () => {
    expect(range(-2, 2)).toEqual([-2, -1, 0, 1]);
  });
  it('throws RangeError when step is 0', () => {
    expect(() => range(0, 5, 0)).toThrow(RangeError);
  });
  it('throws RangeError for non-finite arguments rather than looping forever', () => {
    expect(() => range(0, Infinity)).toThrow(RangeError);
  });
});

describe('binarySearch', () => {
  const arr = [1, 3, 5, 7, 9, 11];
  it('finds every element', () => {
    arr.forEach((v, i) => expect(binarySearch(arr, v)).toBe(i));
  });
  it('returns -1 when absent', () => {
    expect(binarySearch(arr, 0)).toBe(-1);
    expect(binarySearch(arr, 6)).toBe(-1);
    expect(binarySearch(arr, 12)).toBe(-1);
  });
  it('handles empty and single-element arrays', () => {
    expect(binarySearch([], 1)).toBe(-1);
    expect(binarySearch([4], 4)).toBe(0);
    expect(binarySearch([4], 5)).toBe(-1);
  });
  it('handles negative numbers', () => {
    expect(binarySearch([-5, -2, 0, 3], -2)).toBe(1);
  });
  it('returns a valid index among duplicates', () => {
    const dup = [1, 2, 2, 2, 3];
    expect(dup[binarySearch(dup, 2)]).toBe(2);
  });
});

describe('mergeIntervals', () => {
  it('merges overlapping intervals', () => {
    expect(mergeIntervals([[1, 3], [2, 6]])).toEqual([[1, 6]]);
  });
  it('merges touching intervals', () => {
    expect(mergeIntervals([[1, 2], [2, 3]])).toEqual([[1, 3]]);
  });
  it('keeps separate intervals', () => {
    expect(mergeIntervals([[1, 2], [3, 4]])).toEqual([[1, 2], [3, 4]]);
  });
  it('sorts unsorted input', () => {
    expect(mergeIntervals([[8, 10], [1, 3], [2, 4]])).toEqual([[1, 4], [8, 10]]);
  });
  it('handles an interval contained in another', () => {
    expect(mergeIntervals([[1, 10], [2, 3], [4, 5]])).toEqual([[1, 10]]);
  });
  it('handles empty input', () => {
    expect(mergeIntervals([])).toEqual([]);
  });
  it('does not change its input or alias its intervals', () => {
    const input: [number, number][] = [[5, 6], [1, 3], [2, 4]];
    const snapshot = JSON.parse(JSON.stringify(input));
    const out = mergeIntervals(input);
    expect(input).toEqual(snapshot);
    out[0][1] = 999;
    expect(input).toEqual(snapshot);
  });
  it('does not alias a single interval', () => {
    const input: [number, number][] = [[1, 2]];
    expect(mergeIntervals(input)[0]).not.toBe(input[0]);
  });
});

describe('dedupeBy', () => {
  it('keeps the first item per key in original order', () => {
    const items = [
      { id: 1, v: 'a' },
      { id: 2, v: 'b' },
      { id: 1, v: 'c' },
      { id: 3, v: 'd' },
      { id: 2, v: 'e' },
    ];
    expect(dedupeBy(items, (i) => i.id)).toEqual([
      { id: 1, v: 'a' },
      { id: 2, v: 'b' },
      { id: 3, v: 'd' },
    ]);
  });
  it('compares keys by identity for objects', () => {
    const k = {};
    expect(dedupeBy([1, 2, 3], (n) => (n === 3 ? {} : k))).toEqual([1, 3]);
  });
  it('treats falsy and undefined keys as keys', () => {
    expect(dedupeBy([0, 1, 2, 3], (n) => (n % 2 ? undefined : 0))).toEqual([0, 1]);
  });
  it('handles empty input and does not change it', () => {
    expect(dedupeBy([], (x) => x)).toEqual([]);
    const input = [1, 1, 2];
    dedupeBy(input, (x) => x);
    expect(input).toEqual([1, 1, 2]);
  });
});

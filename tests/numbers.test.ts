import { describe, expect, it } from 'vitest';
import { gcd, paginate, retryDelays } from '../src/index.js';

describe('gcd', () => {
  it('computes the gcd', () => {
    expect(gcd(12, 18)).toBe(6);
    expect(gcd(17, 5)).toBe(1);
    expect(gcd(100, 10)).toBe(10);
  });
  it('is symmetric', () => {
    expect(gcd(18, 12)).toBe(gcd(12, 18));
  });
  it('handles zero', () => {
    expect(gcd(0, 7)).toBe(7);
    expect(gcd(7, 0)).toBe(7);
    expect(gcd(0, 0)).toBe(0);
  });
  it('never returns a negative result', () => {
    expect(gcd(-12, 18)).toBe(6);
    expect(gcd(12, -18)).toBe(6);
    expect(gcd(-12, -18)).toBe(6);
    expect(gcd(-5, 0)).toBe(5);
    expect(Object.is(gcd(-0, 0), 0)).toBe(true);
  });
  it('handles large values', () => {
    expect(gcd(2 ** 40, 2 ** 20 * 3)).toBe(2 ** 20);
  });
  it('throws TypeError for non-integers', () => {
    expect(() => gcd(1.5, 2)).toThrow(TypeError);
    expect(() => gcd(2, 0.1)).toThrow(TypeError);
    expect(() => gcd(NaN, 2)).toThrow(TypeError);
    expect(() => gcd(Infinity, 2)).toThrow(TypeError);
  });
});

describe('retryDelays', () => {
  it('doubles each time', () => {
    expect(retryDelays(4, 100, 10_000)).toEqual([100, 200, 400, 800]);
  });
  it('never exceeds the cap', () => {
    expect(retryDelays(6, 100, 500)).toEqual([100, 200, 400, 500, 500, 500]);
  });
  it('caps the first delay too', () => {
    expect(retryDelays(2, 1000, 300)).toEqual([300, 300]);
  });
  it('returns [] for 0 attempts', () => {
    expect(retryDelays(0, 100, 1000)).toEqual([]);
  });
  it('stays capped for very many attempts', () => {
    const d = retryDelays(2000, 100, 5000);
    expect(d).toHaveLength(2000);
    expect(d.every((x) => x <= 5000)).toBe(true);
    expect(d[1999]).toBe(5000);
  });
  it('throws RangeError for invalid attempts', () => {
    expect(() => retryDelays(-1, 1, 1)).toThrow(RangeError);
    expect(() => retryDelays(1.5, 1, 1)).toThrow(RangeError);
  });
});

describe('paginate', () => {
  it('describes a middle page', () => {
    expect(paginate(95, 10, 3)).toEqual({
      page: 3, pages: 10, from: 21, to: 30, hasPrev: true, hasNext: true,
    });
  });
  it('describes the first page', () => {
    expect(paginate(25, 10, 1)).toEqual({
      page: 1, pages: 3, from: 1, to: 10, hasPrev: false, hasNext: true,
    });
  });
  it('describes a short last page', () => {
    expect(paginate(25, 10, 3)).toEqual({
      page: 3, pages: 3, from: 21, to: 25, hasPrev: true, hasNext: false,
    });
  });
  it('handles an exact multiple', () => {
    const r = paginate(20, 10, 2);
    expect(r).toMatchObject({ pages: 2, from: 11, to: 20, hasNext: false });
  });
  it('clamps page above the range', () => {
    expect(paginate(25, 10, 99)).toMatchObject({ page: 3, from: 21, to: 25, hasNext: false });
  });
  it('clamps page below the range', () => {
    expect(paginate(25, 10, 0)).toMatchObject({ page: 1, from: 1, to: 10, hasPrev: false });
    expect(paginate(25, 10, -5).page).toBe(1);
  });
  it('treats NaN page as the first page', () => {
    expect(paginate(25, 10, NaN).page).toBe(1);
  });
  it('handles a single item', () => {
    expect(paginate(1, 10, 1)).toEqual({
      page: 1, pages: 1, from: 1, to: 1, hasPrev: false, hasNext: false,
    });
  });
  it('returns from and to of 0 when total is 0', () => {
    const r = paginate(0, 10, 1);
    expect(r).toMatchObject({ page: 1, from: 0, to: 0, hasPrev: false, hasNext: false });
    expect(paginate(0, 10, 5)).toMatchObject({ from: 0, to: 0, hasPrev: false, hasNext: false });
  });
  it('throws RangeError for invalid pageSize or total', () => {
    expect(() => paginate(10, 0, 1)).toThrow(RangeError);
    expect(() => paginate(10, -1, 1)).toThrow(RangeError);
    expect(() => paginate(10, 2.5, 1)).toThrow(RangeError);
    expect(() => paginate(-1, 10, 1)).toThrow(RangeError);
  });
});

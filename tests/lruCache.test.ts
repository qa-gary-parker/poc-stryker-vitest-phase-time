import { describe, expect, it } from 'vitest';
import { LruCache } from '../src/index.js';

describe('LruCache', () => {
  it('stores and retrieves values', () => {
    const c = new LruCache<string, number>(2);
    c.set('a', 1);
    expect(c.get('a')).toBe(1);
    expect(c.get('missing')).toBeUndefined();
    expect(c.size).toBe(1);
  });

  it('evicts the least recently used key when full', () => {
    const c = new LruCache<string, number>(2);
    c.set('a', 1);
    c.set('b', 2);
    c.set('c', 3);
    expect(c.has('a')).toBe(false);
    expect(c.has('b')).toBe(true);
    expect(c.has('c')).toBe(true);
    expect(c.size).toBe(2);
  });

  it('get marks a key as most recently used', () => {
    const c = new LruCache<string, number>(2);
    c.set('a', 1);
    c.set('b', 2);
    c.get('a');
    c.set('c', 3);
    expect(c.has('a')).toBe(true);
    expect(c.has('b')).toBe(false);
  });

  it('set on an existing key updates it, refreshes it and does not evict', () => {
    const c = new LruCache<string, number>(2);
    c.set('a', 1);
    c.set('b', 2);
    c.set('a', 10);
    expect(c.size).toBe(2);
    expect(c.has('b')).toBe(true);
    c.set('c', 3);
    expect(c.has('b')).toBe(false);
    expect(c.get('a')).toBe(10);
  });

  it('has does not change the order', () => {
    const c = new LruCache<string, number>(2);
    c.set('a', 1);
    c.set('b', 2);
    expect(c.has('a')).toBe(true);
    c.set('c', 3);
    expect(c.has('a')).toBe(false);
    expect(c.has('b')).toBe(true);
  });

  it('a missed get does not change anything', () => {
    const c = new LruCache<string, number>(2);
    c.set('a', 1);
    c.get('zzz');
    expect(c.size).toBe(1);
  });

  it('delete removes a key and reports whether it existed', () => {
    const c = new LruCache<string, number>(2);
    c.set('a', 1);
    expect(c.delete('a')).toBe(true);
    expect(c.delete('a')).toBe(false);
    expect(c.has('a')).toBe(false);
    expect(c.size).toBe(0);
  });

  it('frees room after delete', () => {
    const c = new LruCache<string, number>(2);
    c.set('a', 1);
    c.set('b', 2);
    c.delete('a');
    c.set('c', 3);
    expect(c.has('b')).toBe(true);
    expect(c.has('c')).toBe(true);
  });

  it('works with capacity 1', () => {
    const c = new LruCache<number, string>(1);
    c.set(1, 'a');
    c.set(2, 'b');
    expect(c.has(1)).toBe(false);
    expect(c.get(2)).toBe('b');
  });

  it('can hold undefined and falsy values', () => {
    const c = new LruCache<string, number | undefined>(2);
    c.set('u', undefined);
    c.set('z', 0);
    expect(c.has('u')).toBe(true);
    expect(c.get('z')).toBe(0);
    c.get('u'); // refresh the undefined value
    c.set('n', 1);
    expect(c.has('u')).toBe(true);
    expect(c.has('z')).toBe(false);
  });

  it('never exceeds capacity', () => {
    const c = new LruCache<number, number>(3);
    for (let i = 0; i < 100; i++) c.set(i, i);
    expect(c.size).toBe(3);
    expect([97, 98, 99].every((k) => c.has(k))).toBe(true);
  });

  it.each([0, -1, 1.5, NaN])('throws RangeError for capacity %s', (cap) => {
    expect(() => new LruCache(cap)).toThrow(RangeError);
  });
});

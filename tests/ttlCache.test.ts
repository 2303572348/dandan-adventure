import { describe, expect, it, vi } from 'vitest';
import { TtlCache } from '../src/utils/ttlCache';

function createClock() {
  let time = 100;
  return {
    now: () => time,
    advance(ms: number) {
      time += ms;
    },
  };
}

describe('TtlCache', () => {
  it('stores, retrieves, deletes, and clears entries', () => {
    const cache = new TtlCache<string, number>();

    expect(cache.size).toBe(0);
    expect(cache.set('a', 1).set('b', 2)).toBe(cache);
    expect(cache.size).toBe(2);
    expect(cache.get('a')).toBe(1);
    expect(cache.has('a')).toBe(true);
    expect(cache.get('missing')).toBeUndefined();
    expect(cache.has('missing')).toBe(false);
    expect(cache.delete('a')).toBe(true);
    expect(cache.delete('a')).toBe(false);
    expect(cache.has('a')).toBe(false);
    expect(cache.size).toBe(1);

    cache.clear();
    expect(cache.size).toBe(0);
    expect(cache.get('b')).toBeUndefined();
  });

  it('treats undefined and null values as present', () => {
    const cache = new TtlCache<string, undefined | null>();
    cache.set('undefined', undefined).set('null', null);

    expect(cache.has('undefined')).toBe(true);
    expect(cache.get('undefined')).toBeUndefined();
    expect(cache.has('null')).toBe(true);
    expect(cache.get('null')).toBeNull();
    expect(cache.delete('undefined')).toBe(true);
  });

  it('expires exactly at the deadline and removes entries on access', () => {
    const clock = createClock();
    const cache = new TtlCache<string, number>({ now: clock.now });
    cache.set('read', 1, 10).set('check', 2, 10).set('delete', 3, 10);

    clock.advance(9);
    expect(cache.get('read')).toBe(1);
    expect(cache.has('check')).toBe(true);

    clock.advance(1);
    expect(cache.get('read')).toBeUndefined();
    expect(cache.has('check')).toBe(false);
    expect(cache.delete('delete')).toBe(false);
    expect(cache.prune()).toBe(0);
  });

  it('uses Date.now when no clock is provided', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(100);
      const cache = new TtlCache<string, number>({ defaultTtlMs: 10 });
      cache.set('a', 1);

      vi.setSystemTime(109);
      expect(cache.get('a')).toBe(1);
      vi.setSystemTime(110);
      expect(cache.get('a')).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });

  it('uses the default TTL unless a per-entry TTL overrides it', () => {
    const clock = createClock();
    const cache = new TtlCache<string, number>({ defaultTtlMs: 10, now: clock.now });
    cache.set('default', 1).set('shorter', 2, 5).set('longer', 3, 20).set('permanent', 4, Infinity);

    clock.advance(5);
    expect(cache.has('shorter')).toBe(false);
    expect(cache.has('default')).toBe(true);
    clock.advance(5);
    expect(cache.has('default')).toBe(false);
    expect(cache.get('longer')).toBe(3);
    clock.advance(10);
    expect(cache.has('longer')).toBe(false);
    expect(cache.get('permanent')).toBe(4);
  });

  it.each([undefined, Infinity])('keeps entries by default when defaultTtlMs is %s', (defaultTtlMs) => {
    const clock = createClock();
    const cache = new TtlCache<string, number>({ defaultTtlMs, now: clock.now });
    cache.set('permanent', 1).set('temporary', 2, 5);

    clock.advance(1_000_000);
    expect(cache.size).toBe(1);
    expect(cache.get('permanent')).toBe(1);
    expect(cache.has('temporary')).toBe(false);
  });

  it('skips storage for zero TTL and removes an existing key', () => {
    const cache = new TtlCache<string, number>({ defaultTtlMs: 0 });

    expect(cache.set('default', 1)).toBe(cache);
    expect(cache.has('default')).toBe(false);
    cache.set('a', 2, Infinity);
    expect(cache.has('a')).toBe(true);
    expect(cache.set('a', 3, 0)).toBe(cache);
    expect(cache.has('a')).toBe(false);
    cache.set('b', 4, Infinity).set('b', 5);
    expect(cache.size).toBe(0);
  });

  it('resets the value and expiry when overwriting a key', () => {
    const clock = createClock();
    const cache = new TtlCache<string, number>({ now: clock.now });
    cache.set('a', 1, 10);

    clock.advance(5);
    cache.set('a', 2, 20);
    clock.advance(5);
    expect(cache.get('a')).toBe(2);
    expect(cache.size).toBe(1);
    clock.advance(14);
    expect(cache.get('a')).toBe(2);
    clock.advance(1);
    expect(cache.get('a')).toBeUndefined();
  });

  it('prunes only expired entries and reports the exact count', () => {
    const clock = createClock();
    const cache = new TtlCache<string, number>({ now: clock.now });
    cache.set('first', 1, 5).set('second', 2, 10).set('later', 3, 11).set('permanent', 4);

    clock.advance(10);
    expect(cache.prune()).toBe(2);
    expect(cache.prune()).toBe(0);
    expect(cache.has('first')).toBe(false);
    expect(cache.has('second')).toBe(false);
    expect(cache.get('later')).toBe(3);
    expect(cache.get('permanent')).toBe(4);

    clock.advance(1);
    expect(cache.size).toBe(1);
    expect(cache.prune()).toBe(0);
  });

  it('refreshes recency on get, including when the stored value is undefined', () => {
    const cache = new TtlCache<string, number | undefined>({ maxSize: 2 });
    cache.set('a', undefined).set('b', 2);

    expect(cache.get('a')).toBeUndefined();
    cache.set('c', 3);

    expect(cache.has('a')).toBe(true);
    expect(cache.has('b')).toBe(false);
    expect(cache.get('c')).toBe(3);
    expect(cache.size).toBe(2);
  });

  it('refreshes recency on set while has leaves it in place', () => {
    const cache = new TtlCache<string, number>({ maxSize: 2 });
    cache.set('a', 1).set('b', 2).set('a', 10);

    expect(cache.has('b')).toBe(true);
    cache.set('c', 3);

    expect(cache.has('b')).toBe(false);
    expect(cache.get('a')).toBe(10);
    expect(cache.get('c')).toBe(3);
    expect(cache.size).toBe(2);
  });

  it('prunes an expired entry before evicting the least recently used live entry', () => {
    const clock = createClock();
    const cache = new TtlCache<string, number>({ maxSize: 2, now: clock.now });
    cache.set('oldest', 1).set('expired', 2, 5);

    clock.advance(5);
    cache.set('new', 3);

    expect(cache.prune()).toBe(0);
    expect(cache.has('expired')).toBe(false);
    expect(cache.get('oldest')).toBe(1);
    expect(cache.get('new')).toBe(3);
    expect(cache.size).toBe(2);
  });

  it('evicts an undefined key when it is the least recently used', () => {
    const cache = new TtlCache<string | undefined, number>({ maxSize: 1 });
    cache.set(undefined, 1).set('a', 2);

    expect(cache.has(undefined)).toBe(false);
    expect(cache.get('a')).toBe(2);
    expect(cache.size).toBe(1);
  });

  it.each([0, -1, 1.5, NaN, Infinity, -Infinity])('rejects maxSize %s', (maxSize) => {
    expect(() => new TtlCache({ maxSize })).toThrow(RangeError);
  });

  it.each([-1, NaN, -Infinity])('rejects defaultTtlMs %s', (defaultTtlMs) => {
    expect(() => new TtlCache({ defaultTtlMs })).toThrow(RangeError);
  });

  it.each([-1, NaN, -Infinity])('rejects ttlMs %s without changing the stored value', (ttlMs) => {
    const cache = new TtlCache<string, number>();
    cache.set('a', 1);

    expect(() => cache.set('a', 2, ttlMs)).toThrow(RangeError);
    expect(cache.get('a')).toBe(1);
  });
});

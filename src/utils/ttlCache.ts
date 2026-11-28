/** Configures entry lifetimes, capacity, and the cache clock. */
export interface TtlCacheOptions {
  /** Default lifetime in milliseconds. Omit or use Infinity for no expiration. */
  defaultTtlMs?: number;
  /** Maximum number of live entries. Omit for unlimited capacity. */
  maxSize?: number;
  /** Returns the current time in milliseconds. Defaults to Date.now. */
  now?: () => number;
}

interface CacheEntry<V> {
  value: V;
  expiresAt: number;
}

/** In-memory cache with lazy expiration and optional least-recently-used eviction. */
export class TtlCache<K, V> {
  // Map iteration runs from least to most recently used.
  private readonly entries = new Map<K, CacheEntry<V>>();
  private readonly defaultTtlMs: number;
  private readonly maxSize: number | undefined;
  private readonly now: () => number;

  constructor({ defaultTtlMs = Infinity, maxSize, now = Date.now }: TtlCacheOptions = {}) {
    if (maxSize !== undefined && (!Number.isInteger(maxSize) || maxSize <= 0)) {
      throw new RangeError('maxSize must be a positive integer');
    }
    this.validateTtl(defaultTtlMs);

    this.defaultTtlMs = defaultTtlMs;
    this.maxSize = maxSize;
    this.now = now;
  }

  /** Stores a value and resets its lifetime and recency. A zero TTL removes the key. */
  set(key: K, value: V, ttlMs = this.defaultTtlMs): this {
    this.validateTtl(ttlMs);
    if (ttlMs === 0) {
      this.entries.delete(key);
      return this;
    }

    const expiresAt = ttlMs === Infinity ? Infinity : this.now() + ttlMs;
    this.markRecentlyUsed(key, { value, expiresAt });

    if (this.maxSize !== undefined && this.entries.size > this.maxSize) {
      this.prune();
      if (this.entries.size > this.maxSize) {
        const oldest = this.entries.keys().next();
        if (!oldest.done) {
          this.entries.delete(oldest.value);
        }
      }
    }

    return this;
  }

  /** Returns a live value and refreshes its recency without extending its lifetime. */
  get(key: K): V | undefined {
    const entry = this.getLiveEntry(key);
    if (entry !== undefined) {
      this.markRecentlyUsed(key, entry);
      return entry.value;
    }
    return undefined;
  }

  /** Checks for a live entry without changing its recency. */
  has(key: K): boolean {
    return this.getLiveEntry(key) !== undefined;
  }

  /** Removes the key and returns true only if it held a live entry. */
  delete(key: K): boolean {
    return this.getLiveEntry(key) !== undefined && this.entries.delete(key);
  }

  /** Removes all entries. */
  clear(): void {
    this.entries.clear();
  }

  /** Removes expired entries and returns the number removed. */
  prune(): number {
    const now = this.now();
    let removed = 0;
    for (const [key, entry] of this.entries) {
      if (this.isExpired(entry, now)) {
        this.entries.delete(key);
        removed++;
      }
    }
    return removed;
  }

  /** Returns the number of live entries after pruning. */
  get size(): number {
    this.prune();
    return this.entries.size;
  }

  private getLiveEntry(key: K): CacheEntry<V> | undefined {
    const entry = this.entries.get(key);
    if (entry !== undefined && this.isExpired(entry, this.now())) {
      this.entries.delete(key);
      return undefined;
    }
    return entry;
  }

  private markRecentlyUsed(key: K, entry: CacheEntry<V>): void {
    this.entries.delete(key);
    this.entries.set(key, entry);
  }

  private isExpired(entry: CacheEntry<V>, now: number): boolean {
    return entry.expiresAt !== Infinity && entry.expiresAt <= now;
  }

  private validateTtl(ttlMs: number): void {
    if (Number.isNaN(ttlMs) || ttlMs < 0) {
      throw new RangeError('TTL must be a non-negative number');
    }
  }
}

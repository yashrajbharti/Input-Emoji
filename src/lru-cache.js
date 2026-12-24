/**
 * O(1) Least Recently Used (LRU) cache for frequently/recently used emojis.
 * Does NOT access localStorage directly; persistence is exposed via
 * serialize()/hydrate() and pluggable storage adapters.
 */
export class EmojiLRUCache {
  constructor(maxSize = 32, initialItems = []) {
    this._maxSize = Math.max(1, Number(maxSize) || 32);
    this._map = new Map();
    if (Array.isArray(initialItems) && initialItems.length > 0) {
      this.hydrate(initialItems);
    }
  }

  get maxSize() {
    return this._maxSize;
  }

  get size() {
    return this._map.size;
  }

  setCapacity(maxSize) {
    this._maxSize = Math.max(1, Number(maxSize) || 32);
    while (this._map.size > this._maxSize) {
      const oldestKey = this._map.keys().next().value;
      this._map.delete(oldestKey);
    }
  }

  /**
   * Record usage of an emoji, promoting it to most-recently-used.
   */
  touch(emoji) {
    if (typeof emoji !== "string" || emoji.trim() === "") return this.toArray();
    const prev = this._map.get(emoji);
    if (prev !== undefined) {
      this._map.delete(emoji);
    }
    this._map.set(emoji, {
      emoji,
      count: prev ? prev.count + 1 : 1,
      lastUsed: Date.now(),
    });
    if (this._map.size > this._maxSize) {
      const oldestKey = this._map.keys().next().value;
      this._map.delete(oldestKey);
    }
    return this.toArray();
  }

  has(emoji) {
    return this._map.has(emoji);
  }

  getMeta(emoji) {
    return this._map.get(emoji) || null;
  }

  delete(emoji) {
    return this._map.delete(emoji);
  }

  clear() {
    this._map.clear();
  }

  /**
   * Return emojis ordered from most-recently-used to least-recently-used.
   */
  toArray() {
    return Array.from(this._map.keys()).reverse();
  }

  /**
   * Return detailed metadata entries ordered MRU-first.
   */
  toEntries() {
    return Array.from(this._map.values()).reverse();
  }

  /**
   * Hydrate cache from an MRU-first array of emoji strings or metadata objects.
   */
  hydrate(items) {
    this._map.clear();
    if (!Array.isArray(items)) return;
    const trimmed = items.slice(0, this._maxSize);
    // Insert from oldest to newest so MRU ends up at the tail of Map
    for (let i = trimmed.length - 1; i >= 0; i--) {
      const item = trimmed[i];
      if (typeof item === "string" && item.trim() !== "") {
        this._map.delete(item);
        this._map.set(item, { emoji: item, count: 1, lastUsed: Date.now() - i });
      } else if (item && typeof item.emoji === "string" && item.emoji.trim() !== "") {
        this._map.delete(item.emoji);
        this._map.set(item.emoji, {
          emoji: item.emoji,
          count: Number(item.count) || 1,
          lastUsed: Number(item.lastUsed) || Date.now() - i,
        });
      }
    }
  }

  serialize() {
    return JSON.stringify(this.toEntries());
  }

  static deserialize(raw, maxSize = 32) {
    const cache = new EmojiLRUCache(maxSize);
    if (!raw) return cache;
    try {
      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      cache.hydrate(parsed);
    } catch {
      // ignore malformed persisted state
    }
    return cache;
  }
}

/**
 * In-memory storage adapter (default — never writes to browser localStorage).
 */
export function createMemoryStorageAdapter() {
  const store = new Map();
  return {
    get(key) {
      return store.has(key) ? store.get(key) : null;
    },
    set(key, value) {
      store.set(key, value);
    },
    remove(key) {
      store.delete(key);
    },
  };
}

/**
 * Opt-in localStorage adapter helper for consumers who want browser persistence.
 */
export function createLocalStorageAdapter(prefix = "input-emoji:") {
  return {
    get(key) {
      try {
        if (typeof globalThis.localStorage === "undefined") return null;
        const raw = globalThis.localStorage.getItem(prefix + key);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        if (typeof globalThis.localStorage === "undefined") return;
        globalThis.localStorage.setItem(prefix + key, JSON.stringify(value));
      } catch {
        // ignore quota / private-mode storage errors
      }
    },
    remove(key) {
      try {
        if (typeof globalThis.localStorage === "undefined") return;
        globalThis.localStorage.removeItem(prefix + key);
      } catch {
        // ignore
      }
    },
  };
}

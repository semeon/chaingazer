import { storage } from 'wxt/utils/storage';
import { openDB, IDBPDatabase } from 'idb';
import { normalizeAddress } from '../lib/address';

/**
 * Storage keys used by the application.
 */
export const STORAGE_KEYS = {
  THEME: 'local:theme',
  WATCHLIST: 'local:watchlist',
} as const;

export type Theme = 'light' | 'dark';

export interface WatchlistEntry {
  address: string;
  label: string;
  type: 'hex' | 'ens';
  order: number;
  added_at: string;
}

export interface CachedWalletData {
  address: string;
  eth_balance: string;
  token_count: number | null;
  tokens: { contractAddress: string; symbol: string; name: string; balance: string; decimals: number }[];
  last_updated: string;
}

const DB_NAME = 'chaingazer';
const DB_VERSION = 1;
const WALLET_CACHE_STORE = 'wallet_cache';

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(WALLET_CACHE_STORE)) {
          db.createObjectStore(WALLET_CACHE_STORE, { keyPath: 'address' });
        }
      },
    }).catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

/** Exported for testing only — closes and resets the cached DB connection. */
export async function _resetDbForTesting(): Promise<void> {
  if (dbPromise) {
    try {
      const db = await dbPromise;
      db.close();
    } catch {
      // Already failed or closed
    }
  }
  dbPromise = null;
}

/**
 * Listeners invoked after every watchlist write.
 * Used by SyncService (and potentially others) to react to changes
 * without a circular import.
 */
const _watchlistChangeListeners: Array<(entries: WatchlistEntry[]) => void> = [];

/**
 * Registers a callback that fires after every setWatchlist() write.
 * Returns an unsubscribe function for proper cleanup.
 */
export function onWatchlistChange(cb: (entries: WatchlistEntry[]) => void): () => void {
  _watchlistChangeListeners.push(cb);
  return () => {
    const idx = _watchlistChangeListeners.indexOf(cb);
    if (idx >= 0) _watchlistChangeListeners.splice(idx, 1);
  };
}

/**
 * Encapsulated service for all browser storage access.
 * This acts as the single source of truth for persistence.
 */
export const StorageService = {
  /**
   * Retrieves the current theme preference.
   * Defaults to 'dark' if not set.
   */
  async getTheme(): Promise<Theme> {
    const theme = await storage.getItem<Theme>(STORAGE_KEYS.THEME);
    return theme ?? 'dark';
  },

  /**
   * Persists the theme preference.
   */
  async setTheme(theme: Theme): Promise<void> {
    await storage.setItem(STORAGE_KEYS.THEME, theme);
  },

  /**
   * Watch for theme changes.
   */
  watchTheme(callback: (newTheme: Theme | null) => void) {
    return storage.watch<Theme>(STORAGE_KEYS.THEME, callback);
  },

  /**
   * Retrieves the watchlist entries.
   * Returns an empty array if not set.
   */
  async getWatchlist(): Promise<WatchlistEntry[]> {
    const entries = await storage.getItem<WatchlistEntry[]>(STORAGE_KEYS.WATCHLIST);
    return entries ?? [];
  },

  /**
   * Persists the watchlist entries and notifies the sync listener (fire-and-forget).
   */
  async setWatchlist(entries: WatchlistEntry[]): Promise<void> {
    await storage.setItem(STORAGE_KEYS.WATCHLIST, entries);
    for (const cb of _watchlistChangeListeners) {
      try {
        cb(entries);
      } catch (e) {
        console.warn('[StorageService] Listener error:', e);
      }
    }
  },

  /**
   * Watch for watchlist changes.
   */
  watchWatchlist(callback: (entries: WatchlistEntry[] | null) => void): () => void {
    return storage.watch<WatchlistEntry[]>(STORAGE_KEYS.WATCHLIST, callback);
  },

  /**
   * Reads a cached wallet entry from IndexedDB.
   * Returns null if not found or IndexedDB is unavailable.
   */
  async getCachedWalletData(address: string): Promise<CachedWalletData | null> {
    try {
      const db = await getDb();
      const entry = await db.get(WALLET_CACHE_STORE, normalizeAddress(address));
      return (entry as CachedWalletData) ?? null;
    } catch (e) {
      console.warn('[StorageService] IDB read failed:', e);
      return null;
    }
  },

  /**
   * Writes wallet data to the IndexedDB cache with the current timestamp.
   * Fails gracefully if IndexedDB is unavailable.
   */
  async setCachedWalletData(data: Omit<CachedWalletData, 'last_updated'>): Promise<void> {
    try {
      const db = await getDb();
      const entry: CachedWalletData = {
        ...data,
        address: normalizeAddress(data.address),
        last_updated: new Date().toISOString(),
      };
      await db.put(WALLET_CACHE_STORE, entry);
    } catch (e) {
      console.warn('[StorageService] IDB write failed:', e);
    }
  },

  /**
   * Deletes IndexedDB entries for addresses not in the active watchlist.
   * Fails gracefully if IndexedDB is unavailable.
   */
  async purgeOrphanEntries(activeAddresses: string[]): Promise<void> {
    try {
      const db = await getDb();
      const activeSet = new Set(activeAddresses.map((a) => normalizeAddress(a)));
      const tx = db.transaction(WALLET_CACHE_STORE, 'readwrite');
      const allKeys = await tx.store.getAllKeys();
      for (const key of allKeys) {
        if (!activeSet.has(normalizeAddress(String(key)))) {
          tx.store.delete(key);
        }
      }
      await tx.done;
    } catch (e) {
      console.warn('[StorageService] IDB purge failed:', e);
    }
  },
};

import { StorageService, WatchlistEntry, onWatchlistChange } from './storage';
import { normalizeAddress } from '../lib/address';

/**
 * The sync storage key for the watchlist.
 * Uses the browser.storage.sync API directly (not WXT storage wrapper)
 * because WXT storage abstracts away the sync-specific behavior we need.
 */
const SYNC_KEY = 'sync:watchlist';

/**
 * Semantic comparison of two watchlists — compares by address, label, type, order.
 * Ignores property insertion order and any extra fields.
 */
function watchlistsEqual(a: WatchlistEntry[], b: WatchlistEntry[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (
      a[i].address !== b[i].address ||
      a[i].label !== b[i].label ||
      a[i].type !== b[i].type ||
      a[i].order !== b[i].order ||
      a[i].added_at !== b[i].added_at
    ) return false;
  }
  return true;
}

/**
 * Guard counter to prevent push-on-merge loops.
 * When > 0, one or more merges are in progress and local writes
 * should not be pushed back to sync.
 */
let mergeCount = 0;

/**
 * Merges remote and local watchlist entries using last-write-wins by address.
 * - Entries present in both: keep the one with the later `added_at` timestamp.
 * - Entries only in remote: add to result.
 * - Entries only in local: preserve in result.
 * - Result is sorted by `order` and re-indexed.
 */
export function mergeEntries(
  local: WatchlistEntry[],
  remote: WatchlistEntry[],
): WatchlistEntry[] {
  const merged = new Map<string, WatchlistEntry>();

  // Add all local entries first
  for (const entry of local) {
    merged.set(normalizeAddress(entry.address), entry);
  }

  // Merge remote entries: last-write-wins by added_at
  for (const entry of remote) {
    const key = normalizeAddress(entry.address);
    const existing = merged.get(key);
    if (!existing) {
      // New remote entry — add it
      merged.set(key, entry);
    } else {
      // Conflict — keep the one with the later added_at
      const existingTime = new Date(existing.added_at).getTime();
      const remoteTime = new Date(entry.added_at).getTime();
      if (remoteTime > existingTime) {
        merged.set(key, entry);
      }
    }
  }

  // Re-index order
  const result = Array.from(merged.values());
  result.sort((a, b) => a.order - b.order);
  return result.map((entry, i) => ({ ...entry, order: i }));
}

/**
 * SyncService — independent layer that mirrors the local watchlist
 * to browser.storage.sync for cross-device synchronization.
 *
 * Design principles:
 * - Never blocks user-facing operations (fire-and-forget)
 * - Gracefully degrades when sync is unavailable
 * - Only code that touches browser.storage.sync
 */
export const SyncService = {
  /**
   * Pushes the current watchlist to browser.storage.sync.
   * Fails silently if sync is unavailable or quota is exceeded.
   */
  async pushToSync(entries: WatchlistEntry[]): Promise<void> {
    if (mergeCount > 0) {
      return;
    }

    try {
      await browser.storage.sync.set({ [SYNC_KEY]: entries });
    } catch (e) {
      console.warn('[SyncService] Push to sync failed (continuing without sync):', e);
    }
  },

  /**
   * Pulls the remote watchlist from browser.storage.sync and merges
   * it with the current local watchlist. Writes the merged result
   * back to local storage.
   *
   * Returns the merged entries, or null if sync is unavailable.
   */
  async pullFromSync(): Promise<WatchlistEntry[] | null> {
    mergeCount++;
    try {
      const result = await browser.storage.sync.get(SYNC_KEY);
      const remote = result[SYNC_KEY] as WatchlistEntry[] | undefined;
      if (remote === undefined || !Array.isArray(remote)) {
        return null;
      }

      const local = await StorageService.getWatchlist();
      const merged = mergeEntries(local, remote);

      // Only write if the merge changed something
      if (!watchlistsEqual(merged, local)) {
        await StorageService.setWatchlist(merged);
        return merged;
      }

      return local;
    } catch (e) {
      console.warn('[SyncService] Pull from sync failed (continuing without sync):', e);
      return null;
    } finally {
      mergeCount--;
    }
  },

  /**
   * Starts listening for remote sync changes.
   * Calls the provided callback with merged entries when a remote change arrives.
   *
   * Returns an unsubscribe function.
   */
  startListening(
    onRemoteChange: (merged: WatchlistEntry[]) => void,
  ): () => void {
    const listener = async (
      changes: Record<string, { newValue?: unknown; oldValue?: unknown }>,
      areaName: string,
    ) => {
      if (areaName !== 'sync') return;
      if (!(SYNC_KEY in changes)) return;

      const remote = changes[SYNC_KEY].newValue as WatchlistEntry[] | undefined;
      if (!remote || !Array.isArray(remote)) return;

      mergeCount++;
      try {
        const local = await StorageService.getWatchlist();
        const merged = mergeEntries(local, remote);

        if (!watchlistsEqual(merged, local)) {
          await StorageService.setWatchlist(merged);
          onRemoteChange(merged);
        }
      } catch (e) {
        console.warn('[SyncService] Failed to process remote change:', e);
      } finally {
        mergeCount--;
      }
    };

    try {
      browser.storage.onChanged.addListener(listener);
    } catch (e) {
      console.warn('[SyncService] Failed to register sync listener:', e);
      return () => {};
    }

    return () => {
      try {
        browser.storage.onChanged.removeListener(listener);
      } catch {
        // Ignore cleanup errors
      }
    };
  },

  /** Exposed for testing — resets the merge guard. */
  _resetMergeGuard(): void {
    mergeCount = 0;
  },
};

// Register the sync callback so every StorageService.setWatchlist() automatically pushes.
// The isMerging guard inside pushToSync prevents push-on-merge loops.
onWatchlistChange((entries) => {
  SyncService.pushToSync(entries).catch((e) => {
    console.warn('[sync] Auto-push failed:', e);
  });
});

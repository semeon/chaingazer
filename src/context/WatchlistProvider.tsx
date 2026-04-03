import React, { useEffect, useState, ReactNode, useCallback, useRef } from 'react';
import { StorageService, WatchlistEntry } from '../services/storage';
import { SyncService } from '../services/sync';
import { isValidEthAddress, normalizeAddress } from '../lib/address';
import { downloadJson } from '../hooks/useFileIO';
import { WatchlistContext } from './WatchlistContext';

/**
 * Provider component for watchlist state.
 * Separated from Context to satisfy react-refresh lint rules.
 */
export const WatchlistProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [entries, setEntries] = useState<WatchlistEntry[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const syncUnsubRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const initWatchlist = async () => {
      try {
        const current = await StorageService.getWatchlist();
        setEntries(current);
        // Purge IndexedDB entries for addresses no longer in the watchlist
        const activeAddresses = current.map((e) => e.address);
        await StorageService.purgeOrphanEntries(activeAddresses);

        // Pull remote sync data and merge on startup (fire-and-forget)
        SyncService.pullFromSync().then((merged) => {
          if (merged) {
            setEntries(merged);
          }
        }).catch(() => {
          // Sync pull failed — already logged by SyncService
        });
      } catch (e) {
        console.error('[WatchlistProvider] Failed to load watchlist:', e);
      } finally {
        setIsLoaded(true);
      }
    };

    initWatchlist();

    let unwatch: (() => void) | undefined;
    try {
      unwatch = StorageService.watchWatchlist((newEntries) => {
        if (newEntries) {
          setEntries(newEntries);
        }
      });
    } catch (e) {
      console.error('[WatchlistProvider] Failed to watch watchlist changes:', e);
    }

    // Listen for incoming remote sync changes
    syncUnsubRef.current = SyncService.startListening((merged) => {
      setEntries(merged);
    });

    return () => {
      unwatch?.();
      syncUnsubRef.current?.();
    };
  }, []);

  const addAddress = useCallback(async (
    address: string,
    options?: { label?: string; type?: 'hex' | 'ens' },
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!isValidEthAddress(address)) {
      return { ok: false, error: 'Invalid Ethereum address' };
    }

    // Use a ref-like pattern via setState to read current state
    let updated: WatchlistEntry[] | null = null;
    let error: string | undefined;

    setEntries((prev) => {
      const duplicate = prev.some(
        (entry) => normalizeAddress(entry.address) === normalizeAddress(address)
      );
      if (duplicate) {
        error = 'Address already in watchlist';
        return prev;
      }

      if (prev.length >= 100) {
        error = 'Watchlist is full (max 100)';
        return prev;
      }

      const newEntry: WatchlistEntry = {
        address,
        label: options?.label ?? address,
        type: options?.type ?? 'hex',
        order: prev.length,
        added_at: new Date().toISOString(),
      };

      updated = [...prev, newEntry];
      return updated;
    });

    if (error) return { ok: false, error };
    if (!updated) return { ok: false, error: 'No changes made' };

    try {
      await StorageService.setWatchlist(updated);
    } catch (e) {
      console.error('[WatchlistProvider] Failed to add address:', e);
      // Rollback: re-read from storage
      const current = await StorageService.getWatchlist();
      setEntries(current);
      return { ok: false, error: 'Failed to save to storage' };
    }
    return { ok: true };
  }, []);

  const removeAddress = useCallback(async (address: string): Promise<{ ok: boolean; error?: string }> => {
    let updated: WatchlistEntry[] | null = null;
    let error: string | undefined;

    setEntries((prev) => {
      const index = prev.findIndex(
        (entry) => normalizeAddress(entry.address) === normalizeAddress(address)
      );
      if (index === -1) {
        error = 'Address not found in watchlist';
        return prev;
      }

      updated = prev
        .filter((_, i) => i !== index)
        .map((entry, i) => ({ ...entry, order: i }));
      return updated;
    });

    if (error) return { ok: false, error };
    if (!updated) return { ok: false, error: 'No changes made' };

    try {
      await StorageService.setWatchlist(updated);
    } catch (e) {
      console.error('[WatchlistProvider] Failed to remove address:', e);
      const current = await StorageService.getWatchlist();
      setEntries(current);
      return { ok: false, error: 'Failed to save to storage' };
    }
    return { ok: true };
  }, []);

  const editLabel = useCallback(async (address: string, newLabel: string): Promise<{ ok: boolean; error?: string }> => {
    const trimmed = newLabel.trim().slice(0, 32);
    if (trimmed.length === 0) {
      return { ok: false, error: 'Label cannot be empty' };
    }

    let updated: WatchlistEntry[] | null = null;
    let error: string | undefined;

    setEntries((prev) => {
      const index = prev.findIndex(
        (entry) => normalizeAddress(entry.address) === normalizeAddress(address)
      );
      if (index === -1) {
        error = 'Address not found in watchlist';
        return prev;
      }

      updated = prev.map((entry, i) =>
        i === index ? { ...entry, label: trimmed } : entry
      );
      return updated;
    });

    if (error) return { ok: false, error };
    if (!updated) return { ok: false, error: 'No changes made' };

    try {
      await StorageService.setWatchlist(updated);
    } catch (e) {
      console.error('[WatchlistProvider] Failed to edit label:', e);
      const current = await StorageService.getWatchlist();
      setEntries(current);
      return { ok: false, error: 'Failed to save to storage' };
    }
    return { ok: true };
  }, []);

  const reorderEntry = useCallback(async (address: string, direction: 'up' | 'down'): Promise<{ ok: boolean; error?: string }> => {
    let updated: WatchlistEntry[] | null = null;
    let error: string | undefined;

    setEntries((prev) => {
      const sorted = [...prev].sort((a, b) => a.order - b.order);
      const index = sorted.findIndex(
        (entry) => normalizeAddress(entry.address) === normalizeAddress(address)
      );
      if (index === -1) {
        error = 'Address not found in watchlist';
        return prev;
      }

      const swapIndex = direction === 'up' ? index - 1 : index + 1;
      if (swapIndex < 0 || swapIndex >= sorted.length) {
        error = `Cannot move ${direction}`;
        return prev;
      }

      updated = sorted.map((entry, i) => {
        if (i === index) return { ...entry, order: sorted[swapIndex].order };
        if (i === swapIndex) return { ...entry, order: sorted[index].order };
        return entry;
      });
      updated.sort((a, b) => a.order - b.order);
      return updated;
    });

    if (error) return { ok: false, error };
    if (!updated) return { ok: false, error: 'No changes made' };

    try {
      await StorageService.setWatchlist(updated);
    } catch (e) {
      console.error('[WatchlistProvider] Failed to reorder entry:', e);
      const current = await StorageService.getWatchlist();
      setEntries(current);
      return { ok: false, error: 'Failed to save to storage' };
    }
    return { ok: true };
  }, []);

  const exportWatchlist = useCallback(() => {
    setEntries((prev) => {
      downloadJson(prev);
      return prev;
    });
  }, []);

  const importWatchlist = useCallback(async (newEntries: WatchlistEntry[]): Promise<{ ok: boolean; error?: string }> => {
    if (!Array.isArray(newEntries)) {
      return { ok: false, error: 'Invalid import data' };
    }

    setEntries(newEntries);
    try {
      await StorageService.setWatchlist(newEntries);
    } catch (e) {
      console.error('[WatchlistProvider] Failed to import watchlist:', e);
      const current = await StorageService.getWatchlist();
      setEntries(current);
      return { ok: false, error: 'Failed to save to storage' };
    }
    return { ok: true };
  }, []);

  return (
    <WatchlistContext.Provider value={{ entries, addAddress, removeAddress, editLabel, reorderEntry, exportWatchlist, importWatchlist, isLoaded }}>
      {children}
    </WatchlistContext.Provider>
  );
};

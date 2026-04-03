import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { SyncService, mergeEntries } from './sync';
import { StorageService, WatchlistEntry } from './storage';

// In-memory store-backed mock for local storage (StorageService)
const localStore = new Map<string, unknown>();
vi.mock('./storage', () => ({
  StorageService: {
    getWatchlist: vi.fn(() => Promise.resolve((localStore.get('watchlist') as WatchlistEntry[]) ?? [])),
    setWatchlist: vi.fn((entries: WatchlistEntry[]) => { localStore.set('watchlist', entries); return Promise.resolve(); }),
  },
  STORAGE_KEYS: {
    WATCHLIST: 'local:watchlist',
  },
  onWatchlistChange: vi.fn(),
}));

// In-memory store-backed mock for browser.storage.sync
const syncStore = new Map<string, unknown>();
const mockAddListener = vi.fn();
const mockRemoveListener = vi.fn();

vi.stubGlobal('browser', {
  storage: {
    sync: {
      set: vi.fn((data: Record<string, unknown>) => {
        Object.entries(data).forEach(([k, v]) => syncStore.set(k, v));
        return Promise.resolve();
      }),
      get: vi.fn((key: string) => Promise.resolve(
        syncStore.has(key) ? { [key]: syncStore.get(key) } : {},
      )),
    },
    onChanged: {
      addListener: mockAddListener,
      removeListener: mockRemoveListener,
    },
  },
});

const mockGetWatchlist = StorageService.getWatchlist as Mock;
const mockSetWatchlist = StorageService.setWatchlist as Mock;

function makeEntry(address: string, addedAt: string, label = 'Test', order = 0): WatchlistEntry {
  return { address, label, type: 'hex', order, added_at: addedAt };
}

describe('mergeEntries', () => {
  it('should keep all local entries when remote is empty', () => {
    const local = [makeEntry('0xaaa', '2026-01-01T00:00:00Z', 'A', 0)];
    const result = mergeEntries(local, []);
    expect(result).toEqual(local);
  });

  it('should add remote entries not in local', () => {
    const local = [makeEntry('0xaaa', '2026-01-01T00:00:00Z', 'A', 0)];
    const remote = [makeEntry('0xbbb', '2026-01-02T00:00:00Z', 'B', 0)];
    const result = mergeEntries(local, remote);
    expect(result).toHaveLength(2);
    expect(result[0].address).toBe('0xaaa');
    expect(result[1].address).toBe('0xbbb');
  });

  it('should keep the entry with the later timestamp on conflict', () => {
    const local = [makeEntry('0xaaa', '2026-01-01T00:00:00Z', 'OldLabel', 0)];
    const remote = [makeEntry('0xaaa', '2026-01-02T00:00:00Z', 'NewLabel', 0)];
    const result = mergeEntries(local, remote);
    expect(result).toHaveLength(1);
    expect(result[0].label).toBe('NewLabel');
  });

  it('should keep local entry when local timestamp is later', () => {
    const local = [makeEntry('0xaaa', '2026-01-03T00:00:00Z', 'LocalLabel', 0)];
    const remote = [makeEntry('0xaaa', '2026-01-01T00:00:00Z', 'RemoteLabel', 0)];
    const result = mergeEntries(local, remote);
    expect(result).toHaveLength(1);
    expect(result[0].label).toBe('LocalLabel');
  });

  it('should handle case-insensitive address matching', () => {
    const local = [makeEntry('0xAAA', '2026-01-01T00:00:00Z', 'Upper', 0)];
    const remote = [makeEntry('0xaaa', '2026-01-02T00:00:00Z', 'Lower', 0)];
    const result = mergeEntries(local, remote);
    expect(result).toHaveLength(1);
    expect(result[0].label).toBe('Lower');
  });

  it('should re-index order after merge', () => {
    const local = [makeEntry('0xaaa', '2026-01-01T00:00:00Z', 'A', 5)];
    const remote = [makeEntry('0xbbb', '2026-01-02T00:00:00Z', 'B', 10)];
    const result = mergeEntries(local, remote);
    expect(result[0].order).toBe(0);
    expect(result[1].order).toBe(1);
  });

  it('should preserve local-only entries', () => {
    const local = [
      makeEntry('0xaaa', '2026-01-01T00:00:00Z', 'A', 0),
      makeEntry('0xbbb', '2026-01-01T00:00:00Z', 'B', 1),
    ];
    const remote = [makeEntry('0xaaa', '2026-01-01T00:00:00Z', 'A', 0)];
    const result = mergeEntries(local, remote);
    expect(result).toHaveLength(2);
    expect(result.find((e) => e.address === '0xbbb')).toBeTruthy();
  });
});

describe('SyncService.pushToSync', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    syncStore.clear();
    localStore.clear();
    SyncService._resetMergeGuard();
  });

  it('should push entries to browser.storage.sync and persist them', async () => {
    const entries = [makeEntry('0xaaa', '2026-01-01T00:00:00Z')];
    await SyncService.pushToSync(entries);
    // Verify data actually landed in sync store
    expect(syncStore.get('sync:watchlist')).toEqual(entries);
  });

  it('should catch and log errors when sync is unavailable', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    (browser.storage.sync.set as Mock).mockRejectedValueOnce(new Error('Sync unavailable'));
    const entries = [makeEntry('0xaaa', '2026-01-01T00:00:00Z')];
    await SyncService.pushToSync(entries);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('[SyncService] Push to sync failed'),
      expect.any(Error),
    );
    warnSpy.mockRestore();
  });

  it('should catch quota exceeded errors gracefully', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    (browser.storage.sync.set as Mock).mockRejectedValueOnce(new Error('QUOTA_BYTES_PER_ITEM quota exceeded'));
    await SyncService.pushToSync([makeEntry('0xaaa', '2026-01-01T00:00:00Z')]);
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});

describe('SyncService.pullFromSync', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    syncStore.clear();
    localStore.clear();
    SyncService._resetMergeGuard();
  });

  it('should return null when sync has no data', async () => {
    const result = await SyncService.pullFromSync();
    expect(result).toBeNull();
  });

  it('should merge remote entries with local and write back', async () => {
    const local = [makeEntry('0xaaa', '2026-01-01T00:00:00Z', 'A', 0)];
    const remote = [makeEntry('0xbbb', '2026-01-02T00:00:00Z', 'B', 0)];
    syncStore.set('sync:watchlist', remote);
    localStore.set('watchlist', local);

    const result = await SyncService.pullFromSync();
    expect(result).toHaveLength(2);
    // Verify the merged data was written to local store
    const stored = localStore.get('watchlist') as WatchlistEntry[];
    expect(stored).toHaveLength(2);
    expect(stored.find((e) => e.address === '0xaaa')).toBeTruthy();
    expect(stored.find((e) => e.address === '0xbbb')).toBeTruthy();
  });

  it('should not write to local if merge did not change anything', async () => {
    const entries = [makeEntry('0xaaa', '2026-01-01T00:00:00Z', 'A', 0)];
    syncStore.set('sync:watchlist', entries);
    localStore.set('watchlist', entries);

    const result = await SyncService.pullFromSync();
    expect(result).toEqual(entries);
    expect(mockSetWatchlist).not.toHaveBeenCalled();
  });

  it('should return null and log warning on error', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    (browser.storage.sync.get as Mock).mockRejectedValueOnce(new Error('Sync unavailable'));
    const result = await SyncService.pullFromSync();
    expect(result).toBeNull();
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});

describe('SyncService.startListening', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    syncStore.clear();
    localStore.clear();
    SyncService._resetMergeGuard();
  });

  it('should register a listener on browser.storage.onChanged', () => {
    const callback = vi.fn();
    SyncService.startListening(callback);
    expect(mockAddListener).toHaveBeenCalledWith(expect.any(Function));
  });

  it('should return an unsubscribe function that removes the listener', () => {
    const callback = vi.fn();
    const unsub = SyncService.startListening(callback);
    unsub();
    expect(mockRemoveListener).toHaveBeenCalled();
  });

  it('should process sync area changes for the sync:watchlist key', async () => {
    const callback = vi.fn();
    SyncService.startListening(callback);

    const listener = mockAddListener.mock.calls[0][0];
    const remote = [makeEntry('0xbbb', '2026-01-02T00:00:00Z', 'B', 0)];
    const local = [makeEntry('0xaaa', '2026-01-01T00:00:00Z', 'A', 0)];
    localStore.set('watchlist', local);

    await listener({ 'sync:watchlist': { newValue: remote } }, 'sync');

    // Verify merged data was written to local store
    const stored = localStore.get('watchlist') as WatchlistEntry[];
    expect(stored).toHaveLength(2);
    expect(callback).toHaveBeenCalled();
  });

  it('should ignore non-sync area changes', async () => {
    const callback = vi.fn();
    SyncService.startListening(callback);

    const listener = mockAddListener.mock.calls[0][0];
    await listener({ 'sync:watchlist': { newValue: [] } }, 'local');

    expect(mockGetWatchlist).not.toHaveBeenCalled();
    expect(callback).not.toHaveBeenCalled();
  });

  it('should ignore changes to other keys', async () => {
    const callback = vi.fn();
    SyncService.startListening(callback);

    const listener = mockAddListener.mock.calls[0][0];
    await listener({ 'other:key': { newValue: 'something' } }, 'sync');

    expect(mockGetWatchlist).not.toHaveBeenCalled();
    expect(callback).not.toHaveBeenCalled();
  });
});

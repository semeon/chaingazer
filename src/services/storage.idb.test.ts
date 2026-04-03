import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import 'fake-indexeddb/auto';
import { StorageService, CachedWalletData, _resetDbForTesting } from './storage';

// Mock WXT storage (required by storage.ts import)
vi.mock('wxt/utils/storage', () => ({
  storage: {
    getItem: vi.fn(),
    setItem: vi.fn(),
    watch: vi.fn(),
  },
}));

const makeEntry = (address: string): Omit<CachedWalletData, 'last_updated'> => ({
  address,
  eth_balance: '1.5000',
  token_count: null,
  tokens: [],
});

describe('StorageService IndexedDB Cache', () => {
  beforeEach(async () => {
    // Close and reset the singleton DB connection before deleting
    await _resetDbForTesting();
    const databases = await indexedDB.databases();
    for (const db of databases) {
      if (db.name) indexedDB.deleteDatabase(db.name);
    }
  });

  describe('getCachedWalletData', () => {
    it('returns null for non-existent address', async () => {
      const result = await StorageService.getCachedWalletData('0xNotExist');
      expect(result).toBeNull();
    });

    it('returns cached entry after writing', async () => {
      await StorageService.setCachedWalletData(makeEntry('0xAABB'));

      const result = await StorageService.getCachedWalletData('0xAABB');
      expect(result).not.toBeNull();
      expect(result!.eth_balance).toBe('1.5000');
      expect(result!.token_count).toBeNull();
      expect(result!.last_updated).toBeDefined();
    });

    it('normalizes address to lowercase on read and write', async () => {
      await StorageService.setCachedWalletData(makeEntry('0xAbCd'));

      // Read with different casing should still find it
      const result = await StorageService.getCachedWalletData('0xABCD');
      expect(result).not.toBeNull();
      expect(result!.address).toBe('0xabcd');
    });
  });

  describe('setCachedWalletData', () => {
    it('sets last_updated timestamp automatically', async () => {
      const before = new Date().toISOString();
      await StorageService.setCachedWalletData(makeEntry('0x1111'));
      const after = new Date().toISOString();

      const result = await StorageService.getCachedWalletData('0x1111');
      expect(result!.last_updated >= before).toBe(true);
      expect(result!.last_updated <= after).toBe(true);
    });

    it('overwrites existing entry for same address', async () => {
      await StorageService.setCachedWalletData(makeEntry('0x1111'));
      await StorageService.setCachedWalletData({
        ...makeEntry('0x1111'),
        eth_balance: '99.0000',
      });

      const result = await StorageService.getCachedWalletData('0x1111');
      expect(result!.eth_balance).toBe('99.0000');
    });
  });

  describe('purgeOrphanEntries', () => {
    it('removes entries not in the active address list', async () => {
      await StorageService.setCachedWalletData(makeEntry('0xAAAA'));
      await StorageService.setCachedWalletData(makeEntry('0xBBBB'));
      await StorageService.setCachedWalletData(makeEntry('0xCCCC'));

      await StorageService.purgeOrphanEntries(['0xAAAA', '0xBBBB']);

      expect(await StorageService.getCachedWalletData('0xAAAA')).not.toBeNull();
      expect(await StorageService.getCachedWalletData('0xBBBB')).not.toBeNull();
      expect(await StorageService.getCachedWalletData('0xCCCC')).toBeNull();
    });

    it('purges all entries when active list is empty', async () => {
      await StorageService.setCachedWalletData(makeEntry('0xAAAA'));
      await StorageService.setCachedWalletData(makeEntry('0xBBBB'));

      await StorageService.purgeOrphanEntries([]);

      expect(await StorageService.getCachedWalletData('0xAAAA')).toBeNull();
      expect(await StorageService.getCachedWalletData('0xBBBB')).toBeNull();
    });

    it('handles case-insensitive address comparison', async () => {
      await StorageService.setCachedWalletData(makeEntry('0xaaaa'));

      await StorageService.purgeOrphanEntries(['0xAAAA']);

      expect(await StorageService.getCachedWalletData('0xaaaa')).not.toBeNull();
    });
  });

  describe('dbPromise recovery', () => {
    it('retries connection after initial failure', async () => {
      const origOpen = globalThis.indexedDB.open;
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      // First call fails
      globalThis.indexedDB.open = () => { throw new Error('IDB blocked'); };
      await _resetDbForTesting();
      const result1 = await StorageService.getCachedWalletData('0x1234');
      expect(result1).toBeNull();

      // Restore — next call should recover
      globalThis.indexedDB.open = origOpen;
      await StorageService.setCachedWalletData(makeEntry('0x1234'));
      const result2 = await StorageService.getCachedWalletData('0x1234');
      expect(result2).not.toBeNull();

      warnSpy.mockRestore();
    });
  });

  describe('graceful degradation', () => {
    let warnSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
      warnSpy.mockRestore();
    });

    it('getCachedWalletData returns null when IDB throws', async () => {
      const origOpen = globalThis.indexedDB.open;
      try {
        globalThis.indexedDB.open = () => { throw new Error('IDB blocked'); };
        await _resetDbForTesting();

        const result = await StorageService.getCachedWalletData('0x1234');
        expect(result).toBeNull();
        expect(warnSpy).toHaveBeenCalledWith('[StorageService] IDB read failed:', expect.any(Error));
      } finally {
        globalThis.indexedDB.open = origOpen;
      }
    });

    it('setCachedWalletData does not throw when IDB fails', async () => {
      const origOpen = globalThis.indexedDB.open;
      try {
        globalThis.indexedDB.open = () => { throw new Error('IDB blocked'); };
        await _resetDbForTesting();

        await expect(
          StorageService.setCachedWalletData(makeEntry('0x1234')),
        ).resolves.not.toThrow();
        expect(warnSpy).toHaveBeenCalledWith('[StorageService] IDB write failed:', expect.any(Error));
      } finally {
        globalThis.indexedDB.open = origOpen;
      }
    });

    it('purgeOrphanEntries does not throw when IDB fails', async () => {
      const origOpen = globalThis.indexedDB.open;
      try {
        globalThis.indexedDB.open = () => { throw new Error('IDB blocked'); };
        await _resetDbForTesting();

        await expect(
          StorageService.purgeOrphanEntries(['0x1234']),
        ).resolves.not.toThrow();
        expect(warnSpy).toHaveBeenCalledWith('[StorageService] IDB purge failed:', expect.any(Error));
      } finally {
        globalThis.indexedDB.open = origOpen;
      }
    });
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StorageService, STORAGE_KEYS } from './storage';
import { storage } from 'wxt/utils/storage';

// In-memory store-backed mock for WXT storage
const store = new Map<string, unknown>();
vi.mock('wxt/utils/storage', () => ({
  storage: {
    getItem: vi.fn((key: string) => Promise.resolve(store.get(key) ?? null)),
    setItem: vi.fn((key: string, value: unknown) => { store.set(key, value); return Promise.resolve(); }),
    watch: vi.fn(),
  },
}));

describe('StorageService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    store.clear();
  });

  it('getTheme should return "dark" by default if storage is empty', async () => {
    const theme = await StorageService.getTheme();
    expect(theme).toBe('dark');
  });

  it('getTheme should return the stored theme', async () => {
    await StorageService.setTheme('dark');
    const theme = await StorageService.getTheme();
    expect(theme).toBe('dark');
  });

  it('setTheme should persist and round-trip correctly', async () => {
    await StorageService.setTheme('dark');
    const result = await StorageService.getTheme();
    expect(result).toBe('dark');

    await StorageService.setTheme('light');
    const result2 = await StorageService.getTheme();
    expect(result2).toBe('light');
  });

  it('watchTheme should call storage.watch', () => {
    const cb = vi.fn();
    StorageService.watchTheme(cb);
    expect(storage.watch).toHaveBeenCalledWith(STORAGE_KEYS.THEME, cb);
  });

  it('getWatchlist should return empty array when storage is empty', async () => {
    const entries = await StorageService.getWatchlist();
    expect(entries).toEqual([]);
  });

  it('getWatchlist should return stored entries', async () => {
    const mockEntries = [
      { address: '0x1234567890abcdef1234567890abcdef12345678', label: 'Test', type: 'hex' as const, order: 0, added_at: '2026-01-01T00:00:00Z' },
    ];
    await StorageService.setWatchlist(mockEntries);
    const entries = await StorageService.getWatchlist();
    expect(entries).toEqual(mockEntries);
  });

  it('setWatchlist should persist and round-trip correctly', async () => {
    const mockEntries = [
      { address: '0x1234567890abcdef1234567890abcdef12345678', label: 'Test', type: 'hex' as const, order: 0, added_at: '2026-01-01T00:00:00Z' },
    ];
    await StorageService.setWatchlist(mockEntries);
    const result = await StorageService.getWatchlist();
    expect(result).toEqual(mockEntries);
  });

  it('watchWatchlist should call storage.watch with correct key', () => {
    const cb = vi.fn();
    StorageService.watchWatchlist(cb);
    expect(storage.watch).toHaveBeenCalledWith(STORAGE_KEYS.WATCHLIST, cb);
  });
});

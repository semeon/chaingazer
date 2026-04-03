import { createContext } from 'react';
import type { WatchlistEntry } from '../services/storage';

export interface WatchlistContextValue {
  entries: WatchlistEntry[];
  isLoaded: boolean;
  addAddress: (address: string, options?: { label?: string; type?: 'hex' | 'ens' }) => Promise<{ ok: boolean; error?: string }>;
  removeAddress: (address: string) => Promise<{ ok: boolean; error?: string }>;
  editLabel: (address: string, newLabel: string) => Promise<{ ok: boolean; error?: string }>;
  reorderEntry: (address: string, direction: 'up' | 'down') => Promise<{ ok: boolean; error?: string }>;
  exportWatchlist: () => void;
  importWatchlist: (entries: WatchlistEntry[]) => Promise<{ ok: boolean; error?: string }>;
}

export const WatchlistContext = createContext<WatchlistContextValue | undefined>(undefined);

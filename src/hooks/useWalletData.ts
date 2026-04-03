import { useCallback, useEffect, useRef, useState } from 'react';
import useSWR from 'swr';
import { WalletData } from '../lib/provider';
import { fetchAddressData, fetchTokenBalances } from '../lib/blockscout';
import { StorageService } from '../services/storage';
import { normalizeAddress } from '../lib/address';

/** Shared SWR key prefix — imported by useRefreshAll for key matching. */
export const SWR_WALLET_KEY_PREFIX = 'wallet-data-';

export interface WalletDataResult {
  data: WalletData | undefined;
  isLoading: boolean;
  isValidating: boolean;
  error: Error | undefined;
  tokenError: Error | undefined;
  retry: () => void;
}

/**
 * Simple in-memory cache for IndexedDB snapshots.
 * Populated once per address; used as SWR fallbackData for instant rendering.
 */
const memoryCache = new Map<string, WalletData>();

function toWalletData(cached: Awaited<ReturnType<typeof StorageService.getCachedWalletData>>): WalletData | undefined {
  if (!cached) return undefined;
  return {
    ethBalance: cached.eth_balance,
    tokenCount: cached.token_count,
    tokens: cached.tokens.map((t) => ({
      contractAddress: t.contractAddress,
      name: t.name,
      symbol: t.symbol,
      balance: t.balance,
      decimals: t.decimals,
    })),
  };
}

interface FetcherResult {
  walletData: WalletData;
  tokenError?: Error;
}

const fetcher = async (address: string): Promise<FetcherResult> => {
  const [addressResult, tokensResult] = await Promise.allSettled([
    fetchAddressData(address),
    fetchTokenBalances(address),
  ]);

  if (addressResult.status === 'rejected') {
    throw addressResult.reason;
  }

  const tokens = tokensResult.status === 'fulfilled' ? tokensResult.value : [];
  const tokenError =
    tokensResult.status === 'rejected'
      ? tokensResult.reason instanceof Error
        ? tokensResult.reason
        : new Error(String(tokensResult.reason))
      : undefined;

  const walletData: WalletData = {
    ethBalance: addressResult.value.ethBalance,
    tokenCount: tokens.length,
    tokens,
  };

  // Fire-and-forget: persist to IndexedDB for cold-start cache
  StorageService.setCachedWalletData({
    address,
    eth_balance: walletData.ethBalance,
    token_count: walletData.tokenCount,
    tokens: tokens.map((t) => ({
      contractAddress: t.contractAddress,
      symbol: t.symbol,
      name: t.name,
      balance: t.balance,
      decimals: t.decimals,
    })),
  });

  // Update in-memory cache
  memoryCache.set(normalizeAddress(address), walletData);

  return { walletData, tokenError };
};

export function useWalletData(address: string): WalletDataResult {
  const swrKey = address ? `${SWR_WALLET_KEY_PREFIX}${address}` : null;
  const cacheKey = address ? normalizeAddress(address) : undefined;

  // Track whether we've loaded from IndexedDB yet (triggers re-render with fallback)
  const [fallback, setFallback] = useState<WalletData | undefined>(
    () => (cacheKey ? memoryCache.get(cacheKey) : undefined),
  );

  // Reset fallback when address changes
  const prevCacheKey = useRef(cacheKey);
  if (prevCacheKey.current !== cacheKey) {
    prevCacheKey.current = cacheKey;
    setFallback(cacheKey ? memoryCache.get(cacheKey) : undefined);
  }

  // Hydrate from IndexedDB on each mount for this address
  useEffect(() => {
    if (!address) return;
    const key = normalizeAddress(address);

    // Skip if already in memory cache (populated by a previous fetch or hydration)
    if (memoryCache.has(key)) return;

    let cancelled = false;
    StorageService.getCachedWalletData(address).then((cached) => {
      if (cancelled) return;
      const data = toWalletData(cached);
      if (data && !memoryCache.has(key)) {
        memoryCache.set(key, data);
        setFallback(data);
      }
    });
    return () => { cancelled = true; };
  }, [address]);

  const { data: result, error, isLoading, isValidating, mutate } = useSWR(
    swrKey,
    () => fetcher(address),
    {
      dedupingInterval: 60000,
      revalidateOnFocus: true,
      errorRetryCount: 3,
      errorRetryInterval: 5000,
      fallbackData: fallback ? { walletData: fallback, tokenError: undefined } : undefined,
    },
  );

  const retry = useCallback(() => { mutate(); }, [mutate]);

  return {
    data: result?.walletData,
    isLoading: isLoading && !fallback,
    isValidating,
    error: error instanceof Error ? error : error ? new Error(String(error)) : undefined,
    tokenError: result?.tokenError,
    retry,
  };
}

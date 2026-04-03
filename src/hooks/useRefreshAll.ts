import { useCallback, useState } from 'react';
import { useSWRConfig } from 'swr';
import { SWR_WALLET_KEY_PREFIX } from './useWalletData';
import { SyncService } from '../services/sync';

export function useRefreshAll() {
  const { mutate } = useSWRConfig();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refreshAll = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await SyncService.pullFromSync();
      await mutate(
        (key) => typeof key === 'string' && key.startsWith(SWR_WALLET_KEY_PREFIX),
      );
    } finally {
      setIsRefreshing(false);
    }
  }, [mutate]);

  return { refreshAll, isRefreshing };
}

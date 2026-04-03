import { SyncService } from '../src/services/sync';

export default defineBackground(() => {
  // Start listening for cross-device sync changes
  SyncService.startListening(async () => {
    console.log('[background] Watchlist synced from remote');
  });

  // Set up periodic sync pull every 10 minutes (only if not already scheduled)
  browser.alarms.get('syncWatchlist').then((existing) => {
    if (!existing) {
      browser.alarms.create('syncWatchlist', { periodInMinutes: 10 });
    }
  });
  browser.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === 'syncWatchlist') {
      try {
        await SyncService.pullFromSync();
        console.log('[background] Periodic sync pull completed');
      } catch (e) {
        console.warn('[background] Periodic sync pull failed:', e);
      }
    }
  });

  console.log('[background] ChainGazer background service started', { id: browser.runtime.id });
});

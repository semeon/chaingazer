import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  manifestVersion: 3,
  modules: ['@wxt-dev/module-react'],
  manifest: ({ browser }) => ({
    name: 'ChainGazer',
    ...(browser === 'firefox'
      ? {
          browser_specific_settings: {
            gecko: {
              id: 'chaingazer@semeon.dev',
              data_collection_permissions: {
                required: ['none'],
                optional: [],
              },
            },
          },
          sidebar_action: {
            default_panel: 'sidebar.html',
            default_title: 'ChainGazer Watchlist',
          },
        }
      : {
          side_panel: {
            default_path: 'sidebar.html',
          },
        }),
    permissions: ['storage', 'alarms'],
    host_permissions: [
      'https://ethereum-rpc.publicnode.com/*',
      'https://eth.blockscout.com/*',
    ],
  }),
});

# ChainGazer

A read-only Ethereum address monitor that lives in your browser sidebar. Track wallet balances, token holdings, and ENS names — no wallet connection required.

![Firefox](https://img.shields.io/badge/Firefox-supported-FF7139?logo=firefox-browser&logoColor=white)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue)

## Screenshots

| Watchlist | Add Address | Settings & Details |
|-----------|-------------|-------------------|
| ![Watchlist](docs/screenshots/main.png) | ![Add Address](docs/screenshots/add_wallet.png) | ![Settings](docs/screenshots/settings.png) |

## Features

- **Watchlist** — Add any Ethereum address or ENS name and monitor it from the sidebar
- **Live balances** — ETH and token balances fetched from Blockscout, cached locally
- **ENS resolution** — Paste an ENS name and it resolves automatically
- **Token details** — Drill into any wallet to see its full token breakdown
- **Cross-device sync** — Watchlist syncs across browsers via extension storage
- **Import / Export** — Back up and restore your watchlist as JSON
- **Dark & Light themes** — Night-sky blue and orange palette, adapts to your preference
- **Privacy-first** — No wallet connection, no tracking, no backend. All data stays in your browser

## Tech Stack

- [WXT](https://wxt.dev) — Extension framework (Manifest V3)
- [React 19](https://react.dev) + TypeScript
- [Radix UI](https://radix-ui.com) — Component library and theming
- [SWR](https://swr.vercel.app) — Data fetching with stale-while-revalidate caching
- [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) (via `idb`) — Local persistence

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org) 18+
- [Bun](https://bun.sh) (or npm/yarn)

### Install & Run

```bash
# Install dependencies
bun install

# Start dev mode
bun run dev:firefox
```

The extension will auto-reload on file changes.

### Build for Production

```bash
bun run build:firefox
```

Output lands in `.output/`.

### Run Tests

```bash
bun run test
```

## Project Structure

```
src/
  components/    UI components (WatchlistView, WalletCard, DetailView, etc.)
  context/       React context providers (Watchlist, Navigation, Theme)
  hooks/         Custom hooks (useWalletData, useWatchlist, useInlineEdit, etc.)
  lib/           Utilities (address validation, ENS, Blockscout API, RPC)
  services/      Storage and sync services
entrypoints/
  sidebar/       Main sidebar UI (React app entry point)
  background.ts  Background worker (periodic sync)
  content.ts     Content script
public/
  icon/          Extension icons (16–128px)
```

## Data Sources

- **ETH & token balances** — [Blockscout](https://eth.blockscout.com) API
- **ENS resolution** — [Public Node](https://publicnode.com) Ethereum RPC (`eth_call`)

No API keys required.

## Store Description

**Short** (for store listing summary):

> Monitor Ethereum wallets from your sidebar — track balances, tokens, and ENS names without connecting a wallet.

**Detailed** (for store listing body):

> ChainGazer is a lightweight, privacy-first Ethereum address monitor that runs in your browser sidebar. Add any wallet address or ENS name to your watchlist and keep an eye on ETH balances and ERC-20 token holdings — all without connecting a wallet or signing anything.
>
> Your watchlist is stored locally and syncs across devices through your browser account. No data is sent to third-party servers. Balance data is fetched directly from Blockscout's public API, and ENS names are resolved on-chain.
>
> Features:
> - Add unlimited Ethereum addresses or ENS names
> - View ETH and ERC-20 token balances at a glance
> - Drill into any wallet for a full token breakdown
> - Search and reorder your watchlist
> - Export and import your watchlist as JSON
> - Dark and light themes
> - Zero permissions beyond storage — no access to your browsing data

## License

MIT

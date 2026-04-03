import { fetchWithTimeout } from './fetch';

const BLOCKSCOUT_BASE = 'https://eth.blockscout.com/api/v2';

export interface BlockscoutAddressData {
  ethBalance: string;
  tokenCount: number | null;
}

export interface BlockscoutToken {
  contractAddress: string;
  name: string;
  symbol: string;
  balance: string;
  decimals: number;
}

/**
 * Converts a decimal wei string (e.g. "1500000000000000000") to ETH with 4 decimal places.
 * Uses BigInt to avoid floating-point precision loss.
 */
export function weiToEth(wei: string | null | undefined): string {
  if (!wei || wei === '0') return '0.0000';
  const weiBigInt = BigInt(wei);
  const ETH_DECIMALS = 10n ** 18n;
  const intPart = weiBigInt / ETH_DECIMALS;
  const fracPart = weiBigInt % ETH_DECIMALS;
  const fracStr = fracPart.toString().padStart(18, '0').slice(0, 4);
  return `${intPart}.${fracStr}`;
}

/**
 * Converts a raw token value string using the token's decimal places.
 * E.g. value "1000000", decimals 6 → "1.000000"
 */
function rawToTokenBalance(value: string, decimals: number): string {
  if (!value || value === '0') return '0';
  const big = BigInt(value);
  const divisor = 10n ** BigInt(decimals);
  const intPart = big / divisor;
  const fracPart = big % divisor;
  if (fracPart === 0n) return intPart.toString();
  const fracStr = fracPart.toString().padStart(decimals, '0').replace(/0+$/, '');
  return `${intPart}.${fracStr}`;
}

async function blockscoutFetch(path: string): Promise<Response> {
  return fetchWithTimeout(`${BLOCKSCOUT_BASE}${path}`, {
    method: 'GET',
    headers: { 'Accept': 'application/json' },
  });
}

/**
 * Fetches ETH balance and metadata for an address from Blockscout.
 */
export async function fetchAddressData(address: string): Promise<BlockscoutAddressData> {
  const response = await blockscoutFetch(`/addresses/${address}`);

  if (response.status === 404) {
    return { ethBalance: '0.0000', tokenCount: null };
  }

  if (!response.ok) {
    throw new Error(`Blockscout error: HTTP ${response.status}`);
  }

  let data: { coin_balance?: string; has_tokens?: boolean };
  try {
    data = await response.json();
  } catch {
    throw new Error('Invalid response from Blockscout');
  }

  return {
    ethBalance: weiToEth(data.coin_balance),
    tokenCount: null,
  };
}

/**
 * Fetches ERC-20 token balances for an address from Blockscout.
 * Filters out non-ERC-20 tokens (NFTs, ERC-1155).
 */
export async function fetchTokenBalances(address: string): Promise<BlockscoutToken[]> {
  const response = await blockscoutFetch(`/addresses/${address}/token-balances`);

  if (response.status === 404) {
    return [];
  }

  if (!response.ok) {
    throw new Error(`Blockscout token error: HTTP ${response.status}`);
  }

  let data: Array<{
    value: string;
    token: {
      type: string;
      address: string;
      name: string | null;
      symbol: string | null;
      decimals: string | null;
    };
  }>;
  try {
    data = await response.json();
  } catch {
    throw new Error('Invalid token response from Blockscout');
  }

  if (!Array.isArray(data)) return [];

  return data
    .filter((entry) => entry.token?.type === 'ERC-20')
    .map((entry) => {
      const decimals = parseInt(entry.token.decimals ?? '18', 10);
      return {
        contractAddress: entry.token.address,
        name: entry.token.name ?? 'Unknown Token',
        symbol: entry.token.symbol ?? '???',
        balance: rawToTokenBalance(entry.value, decimals),
        decimals,
      };
    });
}

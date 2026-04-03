import { describe, it, expect, vi, beforeEach } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';
import { fetchAddressData, fetchTokenBalances, weiToEth } from './blockscout';

const fetchMocker = createFetchMock(vi);
fetchMocker.enableMocks();

describe('Blockscout Provider', () => {
  beforeEach(() => {
    fetchMocker.resetMocks();
  });

  describe('weiToEth', () => {
    it('converts standard wei to ETH with 4 decimal places', () => {
      expect(weiToEth('1500000000000000000')).toBe('1.5000');
    });

    it('converts zero to 0.0000', () => {
      expect(weiToEth('0')).toBe('0.0000');
    });

    it('handles null/undefined as 0.0000', () => {
      expect(weiToEth(null)).toBe('0.0000');
      expect(weiToEth(undefined)).toBe('0.0000');
    });

    it('handles large balances without precision loss', () => {
      // 32.147247665992150606 ETH
      expect(weiToEth('32147247665992150606')).toBe('32.1472');
    });

    it('converts 50000 ETH correctly', () => {
      expect(weiToEth('50000000000000000000000')).toBe('50000.0000');
    });
  });

  describe('fetchAddressData', () => {
    it('returns ETH balance from coin_balance field', async () => {
      fetchMocker.mockResponseOnce(JSON.stringify({
        coin_balance: '1500000000000000000',
        has_tokens: true,
      }));

      const result = await fetchAddressData('0x123');
      expect(result.ethBalance).toBe('1.5000');
      expect(result.tokenCount).toBeNull();
    });

    it('returns 0.0000 for 404 address', async () => {
      fetchMocker.mockResponseOnce('', { status: 404 });

      const result = await fetchAddressData('0x123');
      expect(result.ethBalance).toBe('0.0000');
    });

    it('throws on server error', async () => {
      fetchMocker.mockResponseOnce('', { status: 500 });
      await expect(fetchAddressData('0x123')).rejects.toThrow('Blockscout error: HTTP 500');
    });

    it('throws on invalid JSON', async () => {
      fetchMocker.mockResponseOnce('<html>error</html>');
      await expect(fetchAddressData('0x123')).rejects.toThrow('Invalid response from Blockscout');
    });

    it('throws on timeout', async () => {
      fetchMocker.mockAbortOnce();
      await expect(fetchAddressData('0x123')).rejects.toThrow('Request timed out after 5000ms');
    });
  });

  describe('fetchTokenBalances', () => {
    it('returns filtered ERC-20 tokens with converted balances', async () => {
      fetchMocker.mockResponseOnce(JSON.stringify([
        {
          value: '1000000',
          token: { type: 'ERC-20', name: 'USD Coin', symbol: 'USDC', decimals: '6' },
        },
        {
          value: '1',
          token: { type: 'ERC-721', name: 'SomeNFT', symbol: 'NFT', decimals: null },
        },
        {
          value: '2000000000000000000',
          token: { type: 'ERC-20', name: 'Chainlink', symbol: 'LINK', decimals: '18' },
        },
      ]));

      const tokens = await fetchTokenBalances('0x123');
      expect(tokens).toHaveLength(2);
      expect(tokens[0]).toEqual({ name: 'USD Coin', symbol: 'USDC', balance: '1', decimals: 6 });
      expect(tokens[1]).toEqual({ name: 'Chainlink', symbol: 'LINK', balance: '2', decimals: 18 });
    });

    it('returns empty array for 404', async () => {
      fetchMocker.mockResponseOnce('', { status: 404 });
      const tokens = await fetchTokenBalances('0x123');
      expect(tokens).toEqual([]);
    });

    it('returns empty array for empty response', async () => {
      fetchMocker.mockResponseOnce(JSON.stringify([]));
      const tokens = await fetchTokenBalances('0x123');
      expect(tokens).toEqual([]);
    });

    it('handles missing token name/symbol gracefully', async () => {
      fetchMocker.mockResponseOnce(JSON.stringify([
        {
          value: '500',
          token: { type: 'ERC-20', name: null, symbol: null, decimals: '2' },
        },
      ]));

      const tokens = await fetchTokenBalances('0x123');
      expect(tokens[0].name).toBe('Unknown Token');
      expect(tokens[0].symbol).toBe('???');
      expect(tokens[0].balance).toBe('5');
    });

    it('throws on server error', async () => {
      fetchMocker.mockResponseOnce('', { status: 500 });
      await expect(fetchTokenBalances('0x123')).rejects.toThrow('Blockscout token error: HTTP 500');
    });

    it('throws on timeout', async () => {
      fetchMocker.mockAbortOnce();
      await expect(fetchTokenBalances('0x123')).rejects.toThrow('Request timed out after 5000ms');
    });
  });
});

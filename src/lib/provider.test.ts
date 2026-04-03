import { describe, it, expect, vi, beforeEach } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';
import { resolveEnsName, namehash } from './provider';

const fetchMocker = createFetchMock(vi);

// set up fetch mocks
fetchMocker.enableMocks();

describe('Provider Utils', () => {
  beforeEach(() => {
    fetchMocker.resetMocks();
  });

  describe('namehash', () => {
    it('returns zero hash for empty string', () => {
      expect(namehash('')).toBe('0x' + '0'.repeat(64));
    });

    it('returns correct hash for eth', () => {
      expect(namehash('eth')).toBe(
        '0x93cdeb708b7545dc668eb9280176169d1c33cfd8ed6f04690a0bcc88a93fc4ae',
      );
    });

    it('returns correct hash for vitalik.eth', () => {
      expect(namehash('vitalik.eth')).toBe(
        '0xee6c4522aab0003e8d14cd40a6af439055fd2577951148c14b6cea9a53475835',
      );
    });
  });

  describe('resolveEnsName', () => {
    const VITALIK_ADDR_PADDED = '0x000000000000000000000000d8da6bf26964af9d7eed9e03e53415d37aa96045';
    const RESOLVER_ADDR_PADDED = '0x0000000000000000000000004976fb03c32e5b8cfe2b6ccb31c09ba78ebaba41';

    it('resolves a valid ENS name to an address', async () => {
      // Step 1: registry returns resolver address
      fetchMocker.mockResponseOnce(JSON.stringify({
        jsonrpc: '2.0', id: 1,
        result: RESOLVER_ADDR_PADDED,
      }));
      // Step 2: resolver returns addr
      fetchMocker.mockResponseOnce(JSON.stringify({
        jsonrpc: '2.0', id: 1,
        result: VITALIK_ADDR_PADDED,
      }));

      const addr = await resolveEnsName('vitalik.eth');
      expect(addr).toBe('0xd8da6bf26964af9d7eed9e03e53415d37aa96045');
    });

    it('throws for unregistered name (zero resolver)', async () => {
      fetchMocker.mockResponseOnce(JSON.stringify({
        jsonrpc: '2.0', id: 1,
        result: '0x' + '0'.repeat(64),
      }));

      await expect(resolveEnsName('nonexistent.eth')).rejects.toThrow('ENS name could not be resolved');
    });

    it('throws for name with resolver but zero address', async () => {
      fetchMocker.mockResponseOnce(JSON.stringify({
        jsonrpc: '2.0', id: 1,
        result: RESOLVER_ADDR_PADDED,
      }));
      fetchMocker.mockResponseOnce(JSON.stringify({
        jsonrpc: '2.0', id: 1,
        result: '0x' + '0'.repeat(64),
      }));

      await expect(resolveEnsName('noresult.eth')).rejects.toThrow('ENS name could not be resolved');
    });

    it('throws on RPC failure', async () => {
      fetchMocker.mockResponseOnce('Server Error', { status: 500, statusText: 'Internal Server Error' });

      await expect(resolveEnsName('fail.eth')).rejects.toThrow('HTTP 500');
    });
  });
});

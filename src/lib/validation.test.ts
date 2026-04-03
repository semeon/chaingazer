import { describe, it, expect } from 'vitest';
import { getAddressValidationError as getValidationError } from '../lib/validation';

const VALID_ADDR = '0x1234567890abcdef1234567890abcdef12345678';
const VALID_ADDR_2 = '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd';

const makeEntries = (addresses: string[]) =>
  addresses.map((address, i) => ({ address, label: '', type: 'hex' as const, order: i, added_at: '' }));

describe('getValidationError', () => {
  it('returns null for empty input (no error shown yet)', () => {
    expect(getValidationError('', [])).toBeNull();
  });

  it('returns null for a valid, non-duplicate address', () => {
    expect(getValidationError(VALID_ADDR, [])).toBeNull();
  });

  it('returns format error for invalid address', () => {
    expect(getValidationError('0x1234', [])).toBe('Invalid Ethereum address or ENS name');
  });

  it('returns format error for missing 0x prefix', () => {
    expect(getValidationError('1234567890abcdef1234567890abcdef12345678', [])).toBe(
      'Invalid Ethereum address or ENS name',
    );
  });

  it('returns format error for non-hex characters', () => {
    expect(getValidationError('0xGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG', [])).toBe(
      'Invalid Ethereum address or ENS name',
    );
  });

  it('returns null for a valid ENS name', () => {
    expect(getValidationError('vitalik.eth', [])).toBeNull();
  });

  it('returns null for ENS name even if it looks like a hex duplicate', () => {
    const entries = makeEntries([VALID_ADDR]);
    expect(getValidationError('vitalik.eth', entries)).toBeNull();
  });

  it('returns duplicate error for case-insensitive match', () => {
    const entries = makeEntries([VALID_ADDR.toLowerCase()]);
    expect(getValidationError(VALID_ADDR.toUpperCase().replace('X', 'x'), entries)).toBe(
      'This address is already in your watchlist',
    );
  });

  it('returns capacity error when at 100 entries', () => {
    const entries = makeEntries(
      Array.from({ length: 100 }, (_, i) =>
        `0x${i.toString(16).padStart(40, '0')}`
      ),
    );
    expect(getValidationError(VALID_ADDR_2, entries)).toBe(
      'Watchlist is full (100 address limit)',
    );
  });
});

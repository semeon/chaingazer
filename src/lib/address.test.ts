import { describe, it, expect } from 'vitest';
import { isValidEthAddress, truncateAddress } from './address';

describe('isValidEthAddress', () => {
  it('returns true for a valid lowercase address', () => {
    expect(isValidEthAddress('0x1234567890abcdef1234567890abcdef12345678')).toBe(true);
  });

  it('returns true for a valid mixed-case address', () => {
    expect(isValidEthAddress('0xAbCdEf1234567890AbCdEf1234567890AbCdEf12')).toBe(true);
  });

  it('returns false for a too-short address', () => {
    expect(isValidEthAddress('0x1234')).toBe(false);
  });

  it('returns false for an address missing the 0x prefix', () => {
    expect(isValidEthAddress('1234567890abcdef1234567890abcdef12345678')).toBe(false);
  });

  it('returns false for an address with non-hex characters', () => {
    expect(isValidEthAddress('0xGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG')).toBe(false);
  });

  it('returns false for an empty string', () => {
    expect(isValidEthAddress('')).toBe(false);
  });
});

describe('truncateAddress', () => {
  it('truncates correctly to 0x1234…abcd format', () => {
    expect(truncateAddress('0x1234567890abcdef1234567890abcdef1234abcd')).toBe('0x1234\u2026abcd');
  });
});

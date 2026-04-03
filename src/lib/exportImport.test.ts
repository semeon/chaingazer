import { describe, it, expect } from 'vitest';
import { validateWatchlistImport } from './exportImport';

const validEntry = {
  address: '0x1234567890abcdef1234567890abcdef12345678',
  label: 'Test Wallet',
  type: 'hex' as const,
  order: 0,
  added_at: '2026-03-24T00:00:00.000Z',
};

const validEnsEntry = {
  address: '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd',
  label: 'vitalik.eth',
  type: 'ens' as const,
  order: 1,
  added_at: '2026-03-24T00:00:00.000Z',
};

describe('validateWatchlistImport', () => {
  it('accepts a valid array of entries', () => {
    const result = validateWatchlistImport([validEntry, validEnsEntry]);
    expect(result).toHaveLength(2);
    expect(result[0].address).toBe(validEntry.address);
  });

  it('accepts an empty array', () => {
    const result = validateWatchlistImport([]);
    expect(result).toHaveLength(0);
  });

  it('rejects non-array input', () => {
    expect(() => validateWatchlistImport('not an array')).toThrow('expected a JSON array');
    expect(() => validateWatchlistImport({})).toThrow('expected a JSON array');
    expect(() => validateWatchlistImport(null)).toThrow('expected a JSON array');
    expect(() => validateWatchlistImport(42)).toThrow('expected a JSON array');
  });

  it('rejects entry that is not an object', () => {
    expect(() => validateWatchlistImport(['string'])).toThrow('expected an object');
    expect(() => validateWatchlistImport([null])).toThrow('expected an object');
  });

  it('rejects entry missing address', () => {
    const noAddress = { label: validEntry.label, type: validEntry.type, order: validEntry.order, added_at: validEntry.added_at };
    expect(() => validateWatchlistImport([noAddress])).toThrow('"address" must be a string');
  });

  it('rejects entry missing label', () => {
    const noLabel = { address: validEntry.address, type: validEntry.type, order: validEntry.order, added_at: validEntry.added_at };
    expect(() => validateWatchlistImport([noLabel])).toThrow('"label" must be a string');
  });

  it('rejects entry with invalid type', () => {
    expect(() => validateWatchlistImport([{ ...validEntry, type: 'invalid' }])).toThrow(
      '"type" must be "hex" or "ens"',
    );
  });

  it('rejects entry with non-number order', () => {
    expect(() => validateWatchlistImport([{ ...validEntry, order: '0' }])).toThrow(
      '"order" must be a finite non-negative number',
    );
  });

  it('rejects entry missing added_at', () => {
    const noAddedAt = { address: validEntry.address, label: validEntry.label, type: validEntry.type, order: validEntry.order };
    expect(() => validateWatchlistImport([noAddedAt])).toThrow('"added_at" must be a string');
  });

  it('reports the index of the invalid entry', () => {
    expect(() => validateWatchlistImport([validEntry, { ...validEntry, address: 123 }])).toThrow(
      'index 1',
    );
  });
});

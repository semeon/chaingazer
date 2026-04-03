import type { WatchlistEntry } from '../services/storage';
import { isValidEthAddress, isEnsName } from './address';

/**
 * Validates that the given data is a valid WatchlistEntry[].
 * Throws a descriptive error if validation fails.
 */
export function validateWatchlistImport(data: unknown): WatchlistEntry[] {
  if (!Array.isArray(data)) {
    throw new Error('Invalid format: expected a JSON array');
  }

  if (data.length > 100) {
    throw new Error('Import exceeds maximum of 100 entries');
  }

  for (let i = 0; i < data.length; i++) {
    const entry = data[i];
    if (typeof entry !== 'object' || entry === null) {
      throw new Error(`Invalid entry at index ${i}: expected an object`);
    }

    const obj = entry as Record<string, unknown>;

    if (typeof obj.address !== 'string') {
      throw new Error(`Invalid entry at index ${i}: "address" must be a string`);
    }
    if (!isValidEthAddress(obj.address) && !isEnsName(obj.address)) {
      throw new Error(`Invalid entry at index ${i}: "address" is not a valid Ethereum address or ENS name`);
    }
    if (typeof obj.label !== 'string') {
      throw new Error(`Invalid entry at index ${i}: "label" must be a string`);
    }
    if (obj.label.length > 100) {
      throw new Error(`Invalid entry at index ${i}: "label" exceeds maximum length`);
    }
    if (obj.type !== 'hex' && obj.type !== 'ens') {
      throw new Error(`Invalid entry at index ${i}: "type" must be "hex" or "ens"`);
    }
    if (typeof obj.order !== 'number' || !Number.isFinite(obj.order) || obj.order < 0) {
      throw new Error(`Invalid entry at index ${i}: "order" must be a finite non-negative number`);
    }
    if (typeof obj.added_at !== 'string') {
      throw new Error(`Invalid entry at index ${i}: "added_at" must be a string`);
    }
    if (isNaN(new Date(obj.added_at).getTime())) {
      throw new Error(`Invalid entry at index ${i}: "added_at" must be a valid date string`);
    }
  }

  return data as WatchlistEntry[];
}

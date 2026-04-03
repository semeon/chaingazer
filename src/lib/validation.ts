import { isValidEthAddress, isEnsName, normalizeAddress } from './address';

const MAX_WATCHLIST_SIZE = 100;

export function getAddressValidationError(
  input: string,
  entries: { address: string }[],
): string | null {
  if (input.length === 0) return null;
  if (!isValidEthAddress(input) && !isEnsName(input)) return 'Invalid Ethereum address or ENS name';
  if (entries.some((e) => normalizeAddress(e.address) === normalizeAddress(input)))
    return 'This address is already in your watchlist';
  if (entries.length >= MAX_WATCHLIST_SIZE)
    return 'Watchlist is full (100 address limit)';
  return null;
}

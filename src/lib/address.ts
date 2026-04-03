/**
 * Normalizes an Ethereum address by trimming whitespace and lowercasing.
 * Use this everywhere an address is stored, compared, or used as a key.
 */
export function normalizeAddress(address: string): string {
  return address.trim().toLowerCase();
}

/**
 * Validates an Ethereum hex address (0x + 40 hex chars).
 * Normalizes internally so callers don't need to pre-normalize.
 */
export function isValidEthAddress(input: string): boolean {
  return /^0x[0-9a-fA-F]{40}$/.test(normalizeAddress(input));
}

/**
 * Checks whether the input looks like an ENS name (ends with .eth).
 * Normalizes internally so callers don't need to pre-normalize.
 */
export function isEnsName(input: string): boolean {
  return normalizeAddress(input).endsWith('.eth');
}

export function truncateAddress(address: string): string {
  if (address.length <= 10) return address;
  return `${address.slice(0, 6)}\u2026${address.slice(-4)}`;
}

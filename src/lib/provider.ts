import { keccak256 } from 'js-sha3';
import type { BlockscoutToken } from './blockscout';
import { normalizeAddress } from './address';
import { fetchWithTimeout } from './fetch';

export interface WalletData {
  ethBalance: string;
  tokenCount: number | null;
  tokens: BlockscoutToken[];
}

const ETH_RPC_URL = 'https://ethereum-rpc.publicnode.com';

// ENS constants
const ENS_REGISTRY = '0x00000000000C2E074eC69A0dFb2997BA6C7d2e1e';
// keccak256("resolver(bytes32)") → first 4 bytes
const RESOLVER_SELECTOR = '0178b8bf';
// keccak256("addr(bytes32)") → first 4 bytes
const ADDR_SELECTOR = '3b3b57de';
// keccak256("name(bytes32)") → first 4 bytes
const NAME_SELECTOR = '691f3431';

/**
 * Computes the ENS namehash for a given name.
 * See EIP-137: namehash('') = 0x0, namehash('eth') = keccak256(namehash('') + keccak256('eth'))
 */
export function namehash(name: string): string {
  let node = '0000000000000000000000000000000000000000000000000000000000000000';
  if (name) {
    const labels = name.split('.');
    for (let i = labels.length - 1; i >= 0; i--) {
      const labelHash = keccak256(labels[i]);
      node = keccak256(hexToBytes(node + labelHash));
    }
  }
  return '0x' + node;
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

async function ethCall(to: string, data: string): Promise<string> {
  const response = await fetchWithTimeout(ETH_RPC_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      method: 'eth_call',
      params: [{ to, data }, 'latest'],
      id: 1,
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  let result: { result?: string; error?: { message?: string } };
  try {
    result = await response.json();
  } catch {
    throw new Error('Invalid response from RPC node');
  }

  if (result.error) {
    throw new Error(result.error.message || 'RPC Error');
  }

  return result.result ?? '0x';
}

const ZERO_ADDRESS = '0x' + '0'.repeat(40);

/**
 * Resolves an ENS name (e.g., "vitalik.eth") to a hex address.
 * Uses the classic two-step approach: registry → resolver → addr.
 */
export async function resolveEnsName(name: string): Promise<string> {
  const normalizedName = normalizeAddress(name);
  const node = namehash(normalizedName);
  const nodeParam = node.slice(2); // remove 0x prefix

  // Step 1: Get the resolver address from the ENS registry
  const resolverResult = await ethCall(ENS_REGISTRY, '0x' + RESOLVER_SELECTOR + nodeParam);

  if (resolverResult.length < 66) {
    throw new Error('ENS name could not be resolved');
  }
  const resolverAddress = '0x' + resolverResult.slice(26); // last 20 bytes
  if (resolverAddress === ZERO_ADDRESS || resolverResult === '0x' + '0'.repeat(64)) {
    throw new Error('ENS name could not be resolved');
  }

  // Step 2: Call addr(bytes32) on the resolver
  const addrResult = await ethCall(resolverAddress, '0x' + ADDR_SELECTOR + nodeParam);

  if (addrResult.length < 66) {
    throw new Error('ENS name could not be resolved');
  }
  const address = '0x' + addrResult.slice(26); // last 20 bytes
  if (address === ZERO_ADDRESS || addrResult === '0x' + '0'.repeat(64)) {
    throw new Error('ENS name could not be resolved');
  }

  return normalizeAddress(address);
}

/**
 * Resolve a hex address to its primary ENS name via reverse resolution.
 */
export async function reverseResolveAddress(address: string): Promise<string | null> {
  try {
    const addr = normalizeAddress(address).slice(2); // strip 0x
    const reverseName = `${addr}.addr.reverse`;
    const node = namehash(reverseName);
    const nodeParam = node.slice(2);

    // Step 1: Get the resolver for the reverse node
    const resolverResult = await ethCall(ENS_REGISTRY, '0x' + RESOLVER_SELECTOR + nodeParam);
    if (resolverResult.length < 66) return null;
    const resolverAddress = '0x' + resolverResult.slice(26);
    if (resolverAddress === ZERO_ADDRESS || resolverResult === '0x' + '0'.repeat(64)) {
      return null;
    }

    // Step 2: Call name(bytes32) on the resolver
    const nameResult = await ethCall(resolverAddress, '0x' + NAME_SELECTOR + nodeParam);
    if (!nameResult || nameResult === '0x' || nameResult.length < 130) {
      return null;
    }

    // Decode ABI-encoded string: offset (32 bytes @ 2-66) + length (32 bytes @ 66-130) + data (@ 130+)
    const lengthHex = nameResult.slice(66, 130);
    const nameLength = parseInt(lengthHex, 16);
    if (nameLength === 0) return null;

    const nameHex = nameResult.slice(130, 130 + nameLength * 2);
    const nameBytes = hexToBytes(nameHex);
    const name = new TextDecoder().decode(nameBytes);

    if (!name || !name.includes('.')) return null;
    return name;
  } catch (e) {
    console.warn('[ENS] reverse resolution failed:', e);
    return null;
  }
}

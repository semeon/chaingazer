import React, { useState } from 'react';
import { Box, Button, Flex, Heading, IconButton, Skeleton, Text, TextField, Tooltip } from '@radix-ui/themes';
import { NumericFormat } from 'react-number-format';
import { ArrowLeftIcon, CrossIcon, MagnifyingGlassIcon } from './icons';
import { useWalletData } from '../hooks/useWalletData';
import { useWatchlist } from '../hooks/useWatchlist';
import { normalizeAddress } from '../lib/address';
import { useNavigation } from '../hooks/useNavigation';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import { TokenBalance } from './TokenBalance';
import { TokenRowSkeleton } from './TokenRowSkeleton';

const PAGE_SIZE = 30;

interface DetailViewProps {
  address: string;
}

export const DetailView: React.FC<DetailViewProps> = ({ address }) => {
  const { entries } = useWatchlist();
  const { back } = useNavigation();
  const { data, isLoading, error, tokenError, retry } = useWalletData(address);
  const [tokenSearch, setTokenSearch] = useState('');

  const entry = entries.find((e) => normalizeAddress(e.address) === normalizeAddress(address));
  const label = entry?.label ?? address;

  const tokens = data?.tokens ?? [];

  const nonZeroTokens = tokens.filter((t) => {
    const b = t.balance.replace(/^0+\.?0*$/, '');
    return b.length > 0 && b !== '0';
  });

  const query = tokenSearch.toLowerCase().trim();
  const visibleTokens = query
    ? nonZeroTokens.filter((t) => t.name.toLowerCase().includes(query) || t.symbol.toLowerCase().includes(query))
    : nonZeroTokens;

  const { displayCount, hasMore, sentinelRef, resetCount } = useInfiniteScroll(visibleTokens.length, PAGE_SIZE);
  const displayedTokens = visibleTokens.slice(0, displayCount);

  const handleSearchChange = (value: string) => {
    setTokenSearch(value);
    resetCount();
  };

  return (
    <Flex direction="column">
      {/* Header */}
      <Flex align="center" gap="3" px="2" py="2" style={{ borderBottom: '1px solid var(--gray-a5)' }}>
        <IconButton variant="ghost" size="2" onClick={back} aria-label="Back to watchlist">
          <ArrowLeftIcon />
        </IconButton>
        <Heading size="4" truncate>{label}</Heading>
      </Flex>

      {/* Wallet Info */}
      <Flex direction="column" gap="1" px="2" py="2" style={{ borderBottom: '1px solid var(--gray-a5)' }}>
        <Text size="1" color="gray" style={{ fontFamily: 'var(--font-mono)', wordBreak: 'break-all' }}>
          {address}
        </Text>

        {error && !data ? (
          <Flex mt="1" align="center" gap="2">
            <Text size="1" weight="bold" color="red">Failed to load</Text>
            <Button size="1" variant="soft" color="red" onClick={retry}>
              Retry
            </Button>
          </Flex>
        ) : (
          <Box mt="1">
            <Skeleton loading={isLoading}>
              <Tooltip content={`${data?.ethBalance ?? '0'} ETH`}>
                <Text size="5" weight="bold" style={{ fontFamily: 'var(--font-mono)', color: 'var(--balance-color)', cursor: 'default' }}>
                  <NumericFormat value={parseFloat(data?.ethBalance ?? '0')} displayType="text" thousandSeparator decimalScale={2} fixedDecimalScale suffix=" ETH" />
                </Text>
              </Tooltip>
            </Skeleton>
          </Box>
        )}
      </Flex>

      {/* Token header + search */}
      <Flex direction="column" gap="2" px="2" pt="3" pb="2">
        <Text size="1" weight="medium" color="gray" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Tokens{nonZeroTokens.length > 0 ? ` (${nonZeroTokens.length})` : ''}
        </Text>

        {tokenError && (
          <Box p="2" style={{ backgroundColor: 'var(--orange-a3)', borderRadius: 'var(--radius-2)' }}>
            <Text size="1" color="orange">Token data unavailable — try again later</Text>
          </Box>
        )}

        {nonZeroTokens.length > 0 && (
          <TextField.Root
            placeholder="Search token name or symbol..."
            size="2"
            value={tokenSearch}
            onChange={(e) => handleSearchChange(e.target.value)}
          >
            <TextField.Slot side="left">
              <MagnifyingGlassIcon />
            </TextField.Slot>
            {tokenSearch && (
              <TextField.Slot side="right">
                <IconButton
                  size="1"
                  variant="ghost"
                  color="gray"
                  onClick={() => handleSearchChange('')}
                  aria-label="Clear token search"
                >
                  <CrossIcon />
                </IconButton>
              </TextField.Slot>
            )}
          </TextField.Root>
        )}
      </Flex>

      {/* Token list — full-width dividers */}
      {isLoading ? (
        <Box px="2">
          <TokenRowSkeleton />
        </Box>
      ) : displayedTokens.length > 0 ? (
        <Flex direction="column">
          {displayedTokens.map((token) => (
            <Flex
              key={token.contractAddress}
              justify="between"
              px="2"
              py="2"
              style={{ borderBottom: '1px solid var(--gray-a4)', alignItems: 'baseline' }}
            >
              <Flex direction="column" gap="1" style={{ minWidth: 0, flex: 1 }}>
                <Text size="2" weight="medium" truncate>{token.name}</Text>
                <Text size="1" color="gray">{token.symbol}</Text>
              </Flex>
              <TokenBalance value={token.balance} symbol={token.symbol} />
            </Flex>
          ))}
          {hasMore && (
            <Flex ref={sentinelRef} py="2" justify="center">
              <Text size="1" color="gray">Loading more tokens...</Text>
            </Flex>
          )}
        </Flex>
      ) : (
        <Box px="2" py="4">
          <Text size="2" color="gray" align="center" as="p">{query ? 'No matching tokens' : 'No tokens found'}</Text>
        </Box>
      )}
    </Flex>
  );
};

import React, { useMemo, useState } from 'react';
import { Flex, Heading, IconButton, Text, TextField } from '@radix-ui/themes';
import { useWatchlist } from '../hooks/useWatchlist';
import { useRefreshAll } from '../hooks/useRefreshAll';
import { useNavigation } from '../hooks/useNavigation';
import { WalletCard } from './WalletCard';
import { EmptyState } from './EmptyState';
import { CrossIcon, GearIcon, MagnifyingGlassIcon, PlusIcon, RefreshIcon } from './icons';

export const WatchlistView: React.FC = () => {
  const { entries, isLoaded, removeAddress, editLabel, reorderEntry } = useWatchlist();
  const { refreshAll, isRefreshing } = useRefreshAll();
  const { navigate, selectAddress } = useNavigation();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredEntries = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return entries;
    return entries.filter(
      (entry) =>
        entry.label.toLowerCase().includes(query) ||
        entry.address.toLowerCase().includes(query),
    );
  }, [entries, searchQuery]);

  const hasEntries = entries.length > 0;
  const noResults = hasEntries && filteredEntries.length === 0;
  const isFiltering = searchQuery.trim().length > 0;

  return (
    <Flex direction="column">
      {/* Header */}
      <Flex justify="between" align="center" px="2" py="2" style={{ borderBottom: '1px solid var(--gray-a5)' }}>
        <Flex align="center" gap="2">
          <img src={browser.runtime.getURL('/icon/32.png')} width={20} height={20} alt="" />
          <Heading size="4">ChainGazer</Heading>
        </Flex>
        <Flex align="center" gap="2">
          <IconButton
            variant="ghost"
            size="2"
            color="gray"
            onClick={refreshAll}
            disabled={isRefreshing}
            aria-label="Refresh all balances"
            style={isRefreshing ? { animation: 'spin 1s linear infinite' } : undefined}
          >
            <RefreshIcon />
          </IconButton>
          <IconButton variant="ghost" size="2" color="gray" onClick={() => navigate('settings')} aria-label="Open settings">
            <GearIcon />
          </IconButton>
        </Flex>
      </Flex>

      {/* Search — only shown when there are entries */}
      {hasEntries && (
        <Flex px="2" py="2">
          <TextField.Root
            placeholder="Search address or label..."
            size="2"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '100%' }}
          >
            <TextField.Slot side="left">
              <MagnifyingGlassIcon />
            </TextField.Slot>
            {searchQuery && (
              <TextField.Slot side="right">
                <IconButton
                  size="1"
                  variant="ghost"
                  color="gray"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  <CrossIcon />
                </IconButton>
              </TextField.Slot>
            )}
          </TextField.Root>
        </Flex>
      )}

      {/* List */}
      {isLoaded && !hasEntries ? (
        <EmptyState />
      ) : noResults ? (
        <Flex direction="column" align="center" justify="center" gap="2" py="9" px="2">
          <Text size="2" color="gray" align="center">
            No matching addresses
          </Text>
          <Text size="1" color="gray" align="center">
            Try a different search term.
          </Text>
        </Flex>
      ) : (
        <Flex direction="column" gap="2">
          {filteredEntries.map((entry, index) => (
            <WalletCard
              key={entry.address}
              label={entry.label}
              address={entry.address}
              onRemove={() => removeAddress(entry.address)}
              onEditLabel={(newLabel) => editLabel(entry.address, newLabel)}
              onMoveUp={isFiltering ? undefined : () => reorderEntry(entry.address, 'up')}
              onMoveDown={isFiltering ? undefined : () => reorderEntry(entry.address, 'down')}
              isFirst={index === 0}
              isLast={index === entries.length - 1}
              onSelect={() => selectAddress(entry.address)}
            />
          ))}
        </Flex>
      )}

      <IconButton
        size="3"
        radius="full"
        onClick={() => navigate('add')}
        style={{ position: 'fixed', bottom: '16px', right: '16px', boxShadow: 'var(--shadow-4)' }}
      >
        <PlusIcon />
      </IconButton>
    </Flex>
  );
};

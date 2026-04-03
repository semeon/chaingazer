import React, { useState } from 'react';
import { Button, Flex, Text, Skeleton, IconButton, TextField, Tooltip } from '@radix-ui/themes';
import { NumericFormat } from 'react-number-format';
import { truncateAddress, normalizeAddress } from '../lib/address';
import { useWalletData } from '../hooks/useWalletData';
import { useInlineEdit } from '../hooks/useInlineEdit';
import { ChevronUpIcon, ChevronDownIcon, CrossSmallIcon } from './icons';

const MAX_LABEL_LENGTH = 32;

export const WalletCard: React.FC<{
  label: string;
  address: string;
  onRemove?: () => void;
  onEditLabel?: (newLabel: string) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  isFirst?: boolean;
  isLast?: boolean;
  onSelect?: () => void;
}> = ({ label, address, onRemove, onEditLabel, onMoveUp, onMoveDown, isFirst, isLast, onSelect }) => {
  const { data, isLoading, isValidating, error, retry } = useWalletData(address);
  const { editing, editValue, setEditValue, startEdit, commitEdit, cancelEdit } = useInlineEdit(label, onEditLabel);
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <Flex
        direction="column"
        align="center"
        gap="2"
        px="2"
        py="3"
        style={{ borderBottom: '1px solid var(--gray-a4)', backgroundColor: 'var(--red-a2)' }}
      >
        <Text size="2" color="red" align="center">Remove {label}?</Text>
        <Flex gap="2" style={{ width: '100%' }}>
          <Button size="2" variant="soft" color="gray" onClick={() => setConfirming(false)} style={{ flex: 1 }}>Cancel</Button>
          <Button size="2" variant="solid" color="red" onClick={onRemove} style={{ flex: 1 }}>Remove</Button>
        </Flex>
      </Flex>
    );
  }

  return (
    <Flex
      data-wallet-card
      align="center"
      gap="2"
      px="2"
      py="2"
      style={{ borderBottom: '1px solid var(--gray-a4)' }}
    >
      {/* Clickable area: cols 1+2 — navigates to detail view */}
      <Flex
        align="center"
        gap="2"
        onClick={onSelect}
        style={{ cursor: 'pointer', minWidth: 0, flex: 1 }}
      >
        {/* Col 1: Label + address */}
        <Flex direction="column" gap="1" style={{ minWidth: 0, flex: 1 }}>
          {editing ? (
            <TextField.Root
              size="1"
              value={editValue}
              maxLength={MAX_LABEL_LENGTH}
              onChange={(e) => setEditValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitEdit();
                if (e.key === 'Escape') cancelEdit();
              }}
              onBlur={(e) => {
                // Don't commit if focus is moving to another element inside the card (e.g., a button)
                const card = e.currentTarget.closest('[data-wallet-card]');
                if (card && e.relatedTarget instanceof Node && card.contains(e.relatedTarget)) {
                  cancelEdit();
                  return;
                }
                commitEdit();
              }}
              autoFocus
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <Text
              size="2"
              weight="bold"
              onClick={(e) => { e.stopPropagation(); startEdit(); }}
              truncate
              style={{ cursor: 'text' }}
            >
              {normalizeAddress(label) === normalizeAddress(address) ? truncateAddress(address) : label}
            </Text>
          )}
          <Text size="1" color="gray" truncate style={{ fontFamily: 'var(--font-mono)' }}>{address}</Text>
        </Flex>

        {/* Col 2: Balance + token count */}
        {error && !data ? (
          <Flex direction="column" align="end" gap="1" style={{ flexShrink: 0 }}>
            <Text size="1" color="red">Error</Text>
            <Button size="1" variant="soft" color="red" onClick={(e) => { e.stopPropagation(); retry(); }}>
              Retry
            </Button>
          </Flex>
        ) : (
          <Flex direction="column" align="end" gap="1" style={{ flexShrink: 0 }}>
            <Skeleton loading={isLoading}>
              <Tooltip content={`${data?.ethBalance ?? '0'} ETH`}>
                <Text size="2" weight="bold" style={{ fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap', color: 'var(--balance-color)', cursor: 'default' }}>
                  <NumericFormat value={parseFloat(data?.ethBalance ?? '0')} displayType="text" thousandSeparator decimalScale={2} fixedDecimalScale suffix=" ETH" />
                </Text>
              </Tooltip>
            </Skeleton>
            <Flex align="center" gap="1">
              <Skeleton loading={isLoading}>
                <Text size="1" color="gray" style={{ whiteSpace: 'nowrap' }}>{data?.tokenCount ?? '?'} tokens</Text>
              </Skeleton>
              {isValidating && !isLoading && (
                <Text size="1" color="gray" style={{ opacity: 0.5 }}>↻</Text>
              )}
            </Flex>
          </Flex>
        )}
      </Flex>

      {/* Col 3: Controls — outside clickable area */}
      {!editing && (
        <Flex direction="column" align="center" gap="1" style={{ flexShrink: 0, width: 20 }}>
          {onMoveUp && (
            <IconButton
              size="1"
              variant="ghost"
              color="gray"
              disabled={isFirst}
              onClick={onMoveUp}
              aria-label={`Move ${label} up`}
            >
              <ChevronUpIcon />
            </IconButton>
          )}
          {onMoveDown && (
            <IconButton
              size="1"
              variant="ghost"
              color="gray"
              disabled={isLast}
              onClick={onMoveDown}
              aria-label={`Move ${label} down`}
            >
              <ChevronDownIcon />
            </IconButton>
          )}
          {onRemove && (
            <IconButton
              size="1"
              variant="ghost"
              color="gray"
              onClick={() => setConfirming(true)}
              aria-label={`Remove ${label}`}
            >
              <CrossSmallIcon />
            </IconButton>
          )}
        </Flex>
      )}
    </Flex>
  );
};

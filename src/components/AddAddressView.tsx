import React, { useState, useCallback } from 'react';
import { Button, Flex, Heading, IconButton, Text, TextField } from '@radix-ui/themes';
import { ArrowLeftIcon } from './icons';
import { getAddressValidationError } from '../lib/validation';
import { isEnsName, normalizeAddress } from '../lib/address';
import { resolveEnsName, reverseResolveAddress } from '../lib/provider';
import { useWatchlist } from '../hooks/useWatchlist';
import { useNavigation } from '../hooks/useNavigation';

export const AddAddressView: React.FC = () => {
  const { entries, addAddress } = useWatchlist();
  const { back } = useNavigation();
  const [input, setInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const trimmed = input.trim();
  const validationError = getAddressValidationError(trimmed, entries);
  const error = validationError ?? submitError;
  const canSubmit = trimmed.length > 0 && error === null && !submitting;
  const isEns = isEnsName(trimmed);

  const handleSubmit = useCallback(async () => {
    if (!canSubmit) return;
    setSubmitError(null);
    setSubmitting(true);

    let address = trimmed;
    let label: string | undefined;
    let type: 'hex' | 'ens' = 'hex';

    if (isEnsName(trimmed)) {
      try {
        address = await resolveEnsName(trimmed);
        label = normalizeAddress(trimmed);
        type = 'ens';

        if (entries.some((e) => normalizeAddress(e.address) === normalizeAddress(address))) {
          setSubmitError('This address is already in your watchlist');
          setSubmitting(false);
          return;
        }
      } catch {
        setSubmitError('Could not resolve ENS name');
        setSubmitting(false);
        return;
      }
    } else {
      try {
        const ensName = await reverseResolveAddress(address);
        if (ensName) {
          label = ensName;
          type = 'ens';
        }
      } catch {
        // Reverse resolution is best-effort; continue without ENS label
      }
    }

    try {
      const result = await addAddress(address, { label, type });
      if (result.ok) {
        back();
      } else if (result.error) {
        setSubmitError(result.error);
      }
    } catch {
      setSubmitError('Failed to add address');
    } finally {
      setSubmitting(false);
    }
  }, [canSubmit, trimmed, addAddress, back, entries]);

  return (
    <Flex direction="column">
      {/* Header */}
      <Flex align="center" gap="3" px="2" py="2" style={{ borderBottom: '1px solid var(--gray-a5)' }}>
        <IconButton variant="ghost" size="2" onClick={back} aria-label="Back to watchlist">
          <ArrowLeftIcon />
        </IconButton>
        <Heading size="4">Add Address</Heading>
      </Flex>

      {/* Form */}
      <Flex direction="column" gap="3" px="2" pt="3">
        <Text size="2" color="gray">
          Enter an Ethereum address or ENS name (.eth) to add to your watchlist.
        </Text>

        <TextField.Root
          placeholder="0x... or name.eth"
          value={input}
          onChange={(e) => { setInput(e.target.value); setSubmitError(null); }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSubmit();
          }}
          autoFocus
          style={{ fontFamily: 'var(--font-mono)' }}
        />

        {error && (
          <Text size="1" color="red">{error}</Text>
        )}

        <Flex gap="2" style={{ width: '100%' }}>
          <Button variant="soft" color="gray" onClick={back} style={{ flex: 1 }}>
            Cancel
          </Button>
          <Button disabled={!canSubmit} onClick={handleSubmit} style={{ flex: 1 }}>
            {submitting ? (isEns ? 'Resolving…' : 'Adding…') : 'Add'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
};

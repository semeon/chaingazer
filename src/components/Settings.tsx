import React, { useRef, useState } from 'react';
import { Box, Button, Flex, Heading, IconButton, Text } from '@radix-ui/themes';
import { ThemeToggle } from './ThemeToggle';
import { ArrowLeftIcon, DownloadIcon, UploadIcon } from './icons';
import { useWatchlist } from '../hooks/useWatchlist';
import { useNavigation } from '../hooks/useNavigation';
import { readJsonFile } from '../hooks/useFileIO';
import { validateWatchlistImport } from '../lib/exportImport';
import type { WatchlistEntry } from '../services/storage';

export const Settings: React.FC = () => {
  const { exportWatchlist, importWatchlist } = useWatchlist();
  const { back } = useNavigation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmImport, setConfirmImport] = useState<{ entries: WatchlistEntry[] } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleExport = () => {
    exportWatchlist();
  };

  const handleImportClick = () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    try {
      const data = await readJsonFile(file);
      const entries = validateWatchlistImport(data);
      setConfirmImport({ entries });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to import file');
    }
  };

  const handleConfirmImport = async () => {
    if (!confirmImport) return;
    const result = await importWatchlist(confirmImport.entries);
    if (!result.ok) {
      setErrorMessage(result.error ?? 'Import failed');
      // Keep confirmImport so the user can retry
      return;
    }
    setSuccessMessage(`Imported ${confirmImport.entries.length} ${confirmImport.entries.length === 1 ? 'entry' : 'entries'} successfully`);
    setConfirmImport(null);
  };

  return (
    <Flex direction="column">
      {/* Header */}
      <Flex align="center" gap="3" px="2" py="2" style={{ borderBottom: '1px solid var(--gray-a5)' }}>
        <IconButton variant="ghost" size="2" onClick={back} aria-label="Back to watchlist">
          <ArrowLeftIcon />
        </IconButton>
        <Heading size="4">Settings</Heading>
      </Flex>

      {/* Import confirmation — inline, centered */}
      {confirmImport && (
        <Flex direction="column" align="center" gap="2" px="2" py="3" style={{ borderBottom: '1px solid var(--gray-a4)', backgroundColor: 'var(--amber-a2)' }}>
          <Text size="2" align="center">
            Replace your current watchlist with {confirmImport.entries.length}{' '}
            {confirmImport.entries.length === 1 ? 'entry' : 'entries'}?
          </Text>
          <Flex gap="2" style={{ width: '100%' }}>
            <Button size="2" variant="soft" color="gray" onClick={() => setConfirmImport(null)} style={{ flex: 1 }}>Cancel</Button>
            <Button size="2" variant="solid" onClick={handleConfirmImport} style={{ flex: 1 }}>Import</Button>
          </Flex>
        </Flex>
      )}

      {/* Appearance section */}
      <Box px="2" pt="3" pb="1">
        <Text size="1" weight="medium" color="gray" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Appearance
        </Text>
      </Box>
      <Flex justify="between" align="center" px="2" py="2" style={{ borderBottom: '1px solid var(--gray-a4)' }}>
        <Flex direction="column" gap="1">
          <Text size="2" weight="medium">Dark Mode</Text>
          <Text size="1" color="gray">Enable dark interface</Text>
        </Flex>
        <ThemeToggle />
      </Flex>

      {/* Watchlist Data section */}
      <Box px="2" pt="3" pb="1">
        <Text size="1" weight="medium" color="gray" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Watchlist Data
        </Text>
      </Box>
      <Flex
        justify="between"
        align="center"
        px="2"
        py="2"
        style={{ cursor: 'pointer', borderBottom: '1px solid var(--gray-a4)' }}
        onClick={handleExport}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleExport(); }}
      >
        <Flex direction="column" gap="1">
          <Text size="2" weight="medium">Export Data</Text>
          <Text size="1" color="gray">Download local watchlist JSON</Text>
        </Flex>
        <DownloadIcon />
      </Flex>
      <Flex
        justify="between"
        align="center"
        px="2"
        py="2"
        style={{ cursor: 'pointer', borderBottom: '1px solid var(--gray-a4)' }}
        onClick={handleImportClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleImportClick(); }}
      >
        <Flex direction="column" gap="1">
          <Text size="2" weight="medium">Import Data</Text>
          <Text size="1" color="gray">Restore from JSON file</Text>
        </Flex>
        <UploadIcon />
      </Flex>

      {errorMessage && (
        <Box px="2" py="2">
          <Text size="1" color="red">{errorMessage}</Text>
        </Box>
      )}

      {successMessage && (
        <Box px="2" py="2">
          <Text size="1" color="green">{successMessage}</Text>
        </Box>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        style={{ display: 'none' }}
        onChange={handleFileSelected}
      />

      {/* Footer */}
      <Flex direction="column" align="center" gap="1" px="2" pt="5" mt="auto">
        <Text size="1" color="gray">ChainGazer v0.1.0</Text>
        <Text size="1" color="gray">Open Source &bull; Non-Custodial</Text>
      </Flex>
    </Flex>
  );
};

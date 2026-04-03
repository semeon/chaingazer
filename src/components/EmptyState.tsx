import React from 'react';
import { Box, Flex, Text } from '@radix-ui/themes';
import { EyeIcon } from './icons';

export const EmptyState: React.FC = () => (
  <Flex direction="column" align="center" justify="center" gap="2" py="9" px="4">
    <Box style={{ opacity: 0.3, color: 'var(--gray-11)' }}>
      <EyeIcon size={28} />
    </Box>
    <Text size="2" color="gray" align="center">
      No addresses yet.
    </Text>
    <Text size="1" color="gray" align="center">
      Tap + to add your first Ethereum address.
    </Text>
  </Flex>
);

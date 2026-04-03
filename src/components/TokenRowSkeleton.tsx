import React from 'react';
import { Flex, Skeleton } from '@radix-ui/themes';

export const TokenRowSkeleton: React.FC = () => (
  <Flex direction="column">
    {[0, 1, 2, 3, 4].map((i) => (
      <Flex
        key={i}
        justify="between"
        align="center"
        py="2"
        style={i < 4 ? { borderBottom: '1px solid var(--gray-a4)' } : undefined}
      >
        <Flex direction="column" gap="1">
          <Skeleton loading={true} style={{ width: 100, height: 16 }} />
          <Skeleton loading={true} style={{ width: 48, height: 12 }} />
        </Flex>
        <Skeleton loading={true} style={{ width: 80, height: 16 }} />
      </Flex>
    ))}
  </Flex>
);

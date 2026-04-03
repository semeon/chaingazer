import React from 'react';
import { Switch } from '@radix-ui/themes';
import { useTheme } from '../hooks/useTheme';

export const ThemeToggle: React.FC = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <Switch
      checked={theme === 'dark'}
      onCheckedChange={() => toggleTheme()}
      size="2"
      style={{ cursor: 'pointer' }}
    />
  );
};

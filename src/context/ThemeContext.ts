import { createContext } from 'react';
import { Theme } from '../services/storage';

export interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => Promise<void>;
  isLoaded: boolean;
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

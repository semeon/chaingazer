import React, { useEffect, useState, useCallback, ReactNode } from 'react';
import { StorageService, Theme } from '../services/storage';
import { ThemeContext } from './ThemeContext';
import { applyThemeToDocument } from './applyTheme';

/**
 * Provider component for theme state.
 * Separated from Context to satisfy react-refresh lint rules.
 */
export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>('dark');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let unwatch: (() => void) | undefined;

    const initTheme = async () => {
      try {
        const current = await StorageService.getTheme();
        setThemeState(current);
        applyThemeToDocument(current);
      } catch (e) {
        console.error('[ThemeProvider] Failed to load theme, falling back to dark:', e);
        applyThemeToDocument('dark');
      } finally {
        setIsLoaded(true);
      }

      // Register watcher after init completes to avoid overwrite race
      try {
        unwatch = StorageService.watchTheme((newTheme) => {
          if (newTheme) {
            setThemeState(newTheme);
            applyThemeToDocument(newTheme);
          }
        });
      } catch (e) {
        console.error('[ThemeProvider] Failed to watch theme changes:', e);
      }
    };

    initTheme();

    return () => unwatch?.();
  }, []);

  const toggleTheme = useCallback(async () => {
    const next: Theme = theme === 'light' ? 'dark' : 'light';
    setThemeState(next);
    applyThemeToDocument(next);
    try {
      await StorageService.setTheme(next);
    } catch (e) {
      console.error('[ThemeProvider] Failed to persist theme:', e);
    }
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, isLoaded }}>
      {children}
    </ThemeContext.Provider>
  );
};

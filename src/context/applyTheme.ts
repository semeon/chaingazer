import type { Theme } from '../services/storage';

/**
 * Applies the theme class to the <html> element.
 */
export function applyThemeToDocument(theme: Theme): void {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  root.classList.remove('light', 'dark');
  root.classList.add(theme);

  // Also set color-scheme for system-level UI elements
  root.style.colorScheme = theme;
}

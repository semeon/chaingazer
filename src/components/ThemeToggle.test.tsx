import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, cleanup, within } from '@testing-library/react';
import { Theme } from '@radix-ui/themes';
import { ThemeContext, ThemeContextType } from '../context/ThemeContext';
import { ThemeToggle } from './ThemeToggle';

afterEach(cleanup);

function renderToggle(themeValue: ThemeContextType) {
  return render(
    <ThemeContext.Provider value={themeValue}>
      <Theme>
        <ThemeToggle />
      </Theme>
    </ThemeContext.Provider>,
  );
}

describe('ThemeToggle', () => {
  it('renders an accessible switch', () => {
    const { container } = renderToggle({ theme: 'light', toggleTheme: vi.fn(), isLoaded: true });
    const switchEl = within(container).getByRole('switch');
    expect(switchEl).toBeDefined();
  });

  it('reflects light theme as unchecked', () => {
    const { container } = renderToggle({ theme: 'light', toggleTheme: vi.fn(), isLoaded: true });
    const switchEl = within(container).getByRole('switch');
    expect(switchEl.getAttribute('aria-checked')).toBe('false');
  });

  it('reflects dark theme as checked', () => {
    const { container } = renderToggle({ theme: 'dark', toggleTheme: vi.fn(), isLoaded: true });
    const switchEl = within(container).getByRole('switch');
    expect(switchEl.getAttribute('aria-checked')).toBe('true');
  });

  it('calls toggleTheme when clicked', () => {
    const toggleTheme = vi.fn();
    const { container } = renderToggle({ theme: 'light', toggleTheme, isLoaded: true });
    const switchEl = within(container).getByRole('switch');
    fireEvent.click(switchEl);
    expect(toggleTheme).toHaveBeenCalledOnce();
  });
});

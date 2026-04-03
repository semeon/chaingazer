import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderHook } from '@testing-library/react';
import { NavigationContext, NavigationContextValue } from '../context/NavigationContext';
import { useNavigation } from './useNavigation';

describe('useNavigation', () => {
  it('throws error when used outside NavigationProvider', () => {
    // Suppress console.error noise from React during the expected throw
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useNavigation())).toThrow(
      'useNavigation must be used within a NavigationProvider',
    );
    spy.mockRestore();
  });

  it('returns context value when inside provider', () => {
    const mockValue: NavigationContextValue = {
      view: 'main',
      selectedAddress: null,
      navigate: vi.fn(),
      selectAddress: vi.fn(),
      clearSelection: vi.fn(),
      back: vi.fn(),
    };

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <NavigationContext.Provider value={mockValue}>{children}</NavigationContext.Provider>
    );

    const { result } = renderHook(() => useNavigation(), { wrapper });
    expect(result.current).toBe(mockValue);
    expect(result.current.view).toBe('main');
    expect(result.current.selectedAddress).toBeNull();
  });
});

import React, { useState, useCallback, ReactNode } from 'react';
import { NavigationContext, View } from './NavigationContext';

export const NavigationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [view, setView] = useState<View>('main');
  const [selectedAddress, setSelectedAddress] = useState<string | null>(null);

  const navigate = useCallback((target: View) => {
    setSelectedAddress(null);
    setView(target);
  }, []);

  const selectAddress = useCallback((address: string) => {
    setSelectedAddress(address);
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedAddress(null);
  }, []);

  const back = useCallback(() => {
    if (selectedAddress) {
      setSelectedAddress(null);
    } else {
      setView('main');
    }
  }, [selectedAddress]);

  return (
    <NavigationContext.Provider value={{ view, selectedAddress, navigate, selectAddress, clearSelection, back }}>
      {children}
    </NavigationContext.Provider>
  );
};

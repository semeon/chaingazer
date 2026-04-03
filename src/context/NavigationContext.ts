import { createContext } from 'react';

export type View = 'main' | 'settings' | 'add';

export interface NavigationContextValue {
  view: View;
  selectedAddress: string | null;
  navigate: (view: View) => void;
  selectAddress: (address: string) => void;
  clearSelection: () => void;
  back: () => void;
}

export const NavigationContext = createContext<NavigationContextValue | undefined>(undefined);

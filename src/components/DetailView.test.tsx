import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, cleanup, screen } from '@testing-library/react';
import { Theme } from '@radix-ui/themes';
import { WatchlistContext, WatchlistContextValue } from '../context/WatchlistContext';
import { NavigationContext, NavigationContextValue } from '../context/NavigationContext';
import { DetailView } from './DetailView';

// Mock useWalletData
const mockRetry = vi.fn();

const mockUseWalletData = vi.fn(() => ({
  data: { ethBalance: '1.2345', tokenCount: 0, tokens: [] as { name: string; symbol: string; balance: string; decimals: number }[] },
  isLoading: false,
  isValidating: false,
  error: undefined,
  tokenError: undefined,
  retry: mockRetry,
}));

vi.mock('../hooks/useWalletData', () => ({
  useWalletData: (..._args: unknown[]) => mockUseWalletData(),
}));

afterEach(() => {
  cleanup();
  mockUseWalletData.mockReset();
  mockRetry.mockReset();
  mockUseWalletData.mockReturnValue({
    data: { ethBalance: '1.2345', tokenCount: 0, tokens: [] as { name: string; symbol: string; balance: string; decimals: number }[] },
    isLoading: false,
    isValidating: false,
    error: undefined,
    tokenError: undefined,
    retry: mockRetry,
  });
});

const TEST_ADDRESS = '0x1234567890abcdef1234567890abcdef12345678';

const mockBack = vi.fn();

const mockNavigationContext: NavigationContextValue = {
  view: 'main',
  selectedAddress: TEST_ADDRESS,
  navigate: vi.fn(),
  selectAddress: vi.fn(),
  clearSelection: vi.fn(),
  back: mockBack,
};

const mockWatchlistContext: WatchlistContextValue = {
  entries: [
    { address: TEST_ADDRESS, label: 'Test Wallet', type: 'hex', order: 0, added_at: new Date().toISOString() },
  ],
  isLoaded: true,
  addAddress: vi.fn(),
  removeAddress: vi.fn(),
  editLabel: vi.fn(),
  reorderEntry: vi.fn(),
  exportWatchlist: vi.fn(),
  importWatchlist: vi.fn(),
};

function renderDetailView(address = TEST_ADDRESS) {
  return render(
    <NavigationContext.Provider value={mockNavigationContext}>
      <WatchlistContext.Provider value={mockWatchlistContext}>
        <Theme>
          <DetailView address={address} />
        </Theme>
      </WatchlistContext.Provider>
    </NavigationContext.Provider>,
  );
}

describe('DetailView', () => {
  it('renders the wallet label in the header', () => {
    renderDetailView();
    expect(screen.getByText('Test Wallet')).toBeDefined();
  });

  it('renders the full address', () => {
    renderDetailView();
    expect(screen.getByText(TEST_ADDRESS)).toBeDefined();
  });

  it('renders the ETH balance', () => {
    renderDetailView();
    expect(screen.getByText('1.23 ETH')).toBeDefined();
  });

  it('renders "No tokens found" when token list is empty', () => {
    renderDetailView();
    expect(screen.getByText('No tokens found')).toBeDefined();
  });

  it('renders the back button', () => {
    renderDetailView();
    expect(screen.getByRole('button', { name: 'Back to watchlist' })).toBeDefined();
  });

  it('calls back when back button is clicked', () => {
    renderDetailView();
    fireEvent.click(screen.getByRole('button', { name: 'Back to watchlist' }));
    expect(mockBack).toHaveBeenCalledOnce();
  });

  it('renders the Tokens section heading', () => {
    renderDetailView();
    expect(screen.getByText('Tokens')).toBeDefined();
  });

  it('renders token list from hook data', () => {
    mockUseWalletData.mockReturnValueOnce({
      data: {
        ethBalance: '1.2345',
        tokenCount: 2,
        tokens: [
          { name: 'USD Coin', symbol: 'USDC', balance: '1000.5', decimals: 6 },
          { name: 'Chainlink', symbol: 'LINK', balance: '50', decimals: 18 },
        ],
      },
      isLoading: false,
      isValidating: false,
      error: undefined,
      tokenError: undefined,
      retry: mockRetry,
    });

    renderDetailView();

    expect(screen.getByText('USD Coin')).toBeDefined();
    expect(screen.getByText('USDC')).toBeDefined();
    expect(screen.getByText('1,000.50')).toBeDefined();
    expect(screen.getByText('Chainlink')).toBeDefined();
    expect(screen.getByText('LINK')).toBeDefined();
    expect(screen.getByText('50.00')).toBeDefined();
  });

  it('shows error state with retry button when fetch fails', () => {
    mockUseWalletData.mockReturnValueOnce({
      data: undefined as never,
      isLoading: false,
      isValidating: false,
      error: new Error('Network error') as never,
      tokenError: undefined,
      retry: mockRetry,
    });

    renderDetailView();

    expect(screen.getByText('Failed to load')).toBeDefined();
    const retryButton = screen.getByRole('button', { name: 'Retry' });
    expect(retryButton).toBeDefined();
    fireEvent.click(retryButton);
    expect(mockRetry).toHaveBeenCalledOnce();
  });

  it('shows token error banner when token fetch fails', () => {
    mockUseWalletData.mockReturnValueOnce({
      data: { ethBalance: '1.0000', tokenCount: 0, tokens: [] },
      isLoading: false,
      isValidating: false,
      error: undefined,
      tokenError: new Error('Token fetch failed') as never,
      retry: mockRetry,
    });

    renderDetailView();

    expect(screen.getByText('1.00 ETH')).toBeDefined();
    expect(screen.getByText(/Token data unavailable/)).toBeDefined();
  });

  it('hides zero-balance tokens', () => {
    mockUseWalletData.mockReturnValueOnce({
      data: {
        ethBalance: '1.2345',
        tokenCount: 2,
        tokens: [
          { name: 'USD Coin', symbol: 'USDC', balance: '100', decimals: 6 },
          { name: 'Dead Token', symbol: 'DEAD', balance: '0', decimals: 18 },
        ],
      },
      isLoading: false,
      isValidating: false,
      error: undefined,
      tokenError: undefined,
      retry: mockRetry,
    });

    renderDetailView();

    expect(screen.getByText('USD Coin')).toBeDefined();
    expect(screen.queryByText('Dead Token')).toBeNull();
  });
});

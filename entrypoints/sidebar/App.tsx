import { Theme, Box } from '@radix-ui/themes';
import { ThemeProvider } from '../../src/context/ThemeProvider';
import { WatchlistProvider } from '../../src/context/WatchlistProvider';
import { NavigationProvider } from '../../src/context/NavigationProvider';
import { useTheme } from '../../src/hooks/useTheme';
import { useNavigation } from '../../src/hooks/useNavigation';
import { Settings } from '../../src/components/Settings';
import { WatchlistView } from '../../src/components/WatchlistView';
import { DetailView } from '../../src/components/DetailView';
import { AddAddressView } from '../../src/components/AddAddressView';

const SidebarApp: React.FC = () => {
  const { theme, isLoaded } = useTheme();
  const { view, selectedAddress } = useNavigation();

  if (!isLoaded) return null;

  const renderView = () => {
    if (selectedAddress) return <DetailView address={selectedAddress} />;
    switch (view) {
      case 'settings': return <Settings />;
      case 'add': return <AddAddressView />;
      default: return <WatchlistView />;
    }
  };

  return (
    <Theme appearance={theme} accentColor="blue" grayColor="slate" radius="medium" scaling="95%">
      <Box style={{ minHeight: '100vh' }}>
        {renderView()}
      </Box>
    </Theme>
  );
};

function App() {
  return (
    <ThemeProvider>
      <WatchlistProvider>
        <NavigationProvider>
          <SidebarApp />
        </NavigationProvider>
      </WatchlistProvider>
    </ThemeProvider>
  );
}

export default App;

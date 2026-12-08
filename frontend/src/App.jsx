import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/UiStates';
import { WatchlistProvider } from './context/WatchlistContext';
import { AppLayout } from './layouts/AppLayout';
import { AssetDetailPage } from './pages/AssetDetailPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExplorerPage } from './pages/ExplorerPage';
import { MethodologyPage } from './pages/MethodologyPage';
import { PulseAIPage } from './pages/PulseAIPage';
import { PulseDetectPage } from './pages/PulseDetectPage';
import { PulseRiskPage } from './pages/PulseRiskPage';
import { PulseScanPage } from './pages/PulseScanPage';
import { WatchlistPage } from './pages/WatchlistPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <WatchlistProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<AppLayout />}>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/explorer" element={<ExplorerPage />} />
                <Route path="/asset/:symbol" element={<AssetDetailPage />} />
                <Route path="/anomalies" element={<PulseDetectPage />} />
                <Route path="/ai" element={<PulseAIPage />} />
                <Route path="/scanner" element={<PulseScanPage />} />
                <Route path="/risk" element={<PulseRiskPage />} />
                <Route path="/watchlist" element={<WatchlistPage />} />
                <Route path="/methodology" element={<MethodologyPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </WatchlistProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;

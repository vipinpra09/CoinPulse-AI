import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/UiStates';
import { TradingProvider } from './context/TradingContext';
import { WatchlistProvider } from './context/WatchlistContext';
import { AppLayout } from './layouts/AppLayout';
import { AlertsPage } from './pages/AlertsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AssetDetailPage } from './pages/AssetDetailPage';
import { BacktestPage } from './pages/BacktestPage';
import { CmcDataPage } from './pages/CmcDataPage';
import { ComparePage } from './pages/ComparePage';
import { DashboardPage } from './pages/DashboardPage';
import { EdgeCheckPage } from './pages/EdgeCheckPage';
import { ExplorerPage } from './pages/ExplorerPage';
import { JournalPage } from './pages/JournalPage';
import { LandingPage } from './pages/LandingPage';
import { MethodologyPage } from './pages/MethodologyPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { PulseAIPage } from './pages/PulseAIPage';
import { PulseDetectPage } from './pages/PulseDetectPage';
import { PulseRiskPage } from './pages/PulseRiskPage';
import { PulseScanPage } from './pages/PulseScanPage';
import { StartHerePage } from './pages/StartHerePage';
import { StrategiesPage } from './pages/StrategiesPage';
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
          <TradingProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route element={<AppLayout />}>
                  <Route path="/hub" element={<StartHerePage />} />
                  <Route path="/edge-check" element={<EdgeCheckPage />} />
                  <Route path="/explorer" element={<ExplorerPage />} />
                  <Route path="/portfolio" element={<PortfolioPage />} />
                  <Route path="/backtest" element={<BacktestPage />} />
                  <Route path="/strategies" element={<StrategiesPage />} />
                  <Route path="/alerts" element={<AlertsPage />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/compare" element={<ComparePage />} />
                  <Route path="/journal" element={<JournalPage />} />
                  <Route path="/analytics" element={<AnalyticsPage />} />
                  <Route path="/cmc-data" element={<CmcDataPage />} />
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
          </TradingProvider>
        </WatchlistProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;

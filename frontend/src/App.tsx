import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WorkspaceProvider } from './hooks/useWorkspaceContext';
import { AppLayout } from './layouts/AppLayout';
import { AboutPage } from './pages/AboutPage';
import { AnalyseRequestPage } from './pages/AnalyseRequestPage';
import { ChangeRequestsPage } from './pages/ChangeRequestsPage';
import { ClarificationsPage } from './pages/ClarificationsPage';
import { HistoryPage } from './pages/HistoryPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OverviewPage } from './pages/OverviewPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { ProjectBriefsPage } from './pages/ProjectBriefsPage';
import { ScopeComparisonPage } from './pages/ScopeComparisonPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route index element={<OverviewPage />} />
              <Route path="/analyse" element={<AnalyseRequestPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/briefs" element={<ProjectBriefsPage />} />
              <Route path="/clarifications" element={<ClarificationsPage />} />
              <Route path="/insights/comparison" element={<ScopeComparisonPage />} />
              <Route path="/insights/changes" element={<ChangeRequestsPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </WorkspaceProvider>
    </ErrorBoundary>
  );
}

import React, { useCallback, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useDashboardStats } from './hooks/useDashboardStats';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import DashboardPage from './pages/DashboardPage';
import ApplicantsPage from './pages/ApplicantsPage';
import UploadPage from './pages/UploadPage';
import ImportHistoryPage from './pages/ImportHistoryPage';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const {
    stats,
    cities,
    loading: statsLoading,
    error: statsError,
    dbStatus,
  } = useDashboardStats(refreshKey);

  const triggerRefresh = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        stats={stats}
      />

      <div className="main-area">
        <Header
          activePage={activePage}
          dbStatus={dbStatus}
          isRefreshing={statsLoading}
          onRefresh={triggerRefresh}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onQuickUpload={() => setActivePage('upload')}
        />

        <main className="page-content">
          {statsError && dbStatus.state === 'offline' ? (
            <div className="alert alert-error" style={{ marginTop: 0 }} role="alert">
              <AlertTriangle size={19} style={{ flexShrink: 0, marginTop: '1px' }} />
              <div className="alert-content">
                <div className="alert-title">
                  <span>Backend / PostgreSQL Connection Required</span>
                  {statsError.code ? <span className="alert-code">{statsError.code}</span> : null}
                </div>
                <p className="alert-message">{statsError.message}</p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={triggerRefresh}>
                Retry
              </button>
            </div>
          ) : null}

          {activePage === 'dashboard' ? (
            <DashboardPage
              stats={stats}
              cities={cities}
              statsLoading={statsLoading}
              refreshKey={refreshKey}
              onDataChanged={triggerRefresh}
              onNavigate={setActivePage}
            />
          ) : null}

          {activePage === 'applicants' ? (
            <ApplicantsPage
              cities={cities}
              citiesLoading={statsLoading}
              refreshKey={refreshKey}
              onDataChanged={triggerRefresh}
              onNavigate={setActivePage}
            />
          ) : null}

          {activePage === 'upload' ? (
            <UploadPage onDataChanged={triggerRefresh} onNavigate={setActivePage} />
          ) : null}

          {activePage === 'history' ? (
            <ImportHistoryPage refreshKey={refreshKey} onNavigate={setActivePage} />
          ) : null}
        </main>
      </div>
    </div>
  );
}

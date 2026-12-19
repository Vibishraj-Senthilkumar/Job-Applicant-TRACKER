import React from 'react';
import { Menu, RefreshCw, UploadCloud } from 'lucide-react';
import LoadingSpinner from '../common/LoadingSpinner';

const PAGE_META = {
  dashboard: {
    title: 'HR Dashboard',
    subtitle: 'Real-time applicant analytics, CSV ingestion, and duplicate monitoring',
  },
  applicants: {
    title: 'Applicants Directory',
    subtitle: 'Search, filter by city or email validity, and export clean records',
  },
  upload: {
    title: 'Upload Applicant CSV',
    subtitle: 'Server-side column validation, email deduplication, and safe transactions',
  },
  history: {
    title: 'Import History',
    subtitle: 'Audit log of every processed CSV batch stored in PostgreSQL',
  },
};

export default function Header({
  activePage,
  dbStatus,
  isRefreshing,
  onRefresh,
  onOpenMobileMenu,
  onQuickUpload,
}) {
  const meta = PAGE_META[activePage] || PAGE_META.dashboard;

  return (
    <header className="top-header">
      <div className="header-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div>
          <h1 className="page-title">{meta.title}</h1>
          <p className="page-subtitle">{meta.subtitle}</p>
        </div>
      </div>

      <div className="header-actions">
        <span
          className={`db-status-pill ${dbStatus.state}`}
          title={dbStatus.label}
        >
          {dbStatus.state === 'checking' ? (
            <LoadingSpinner size={12} />
          ) : (
            <span className="status-dot" />
          )}
          <span className="db-status-label">{dbStatus.label}</span>
        </span>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          title="Refresh data from PostgreSQL"
        >
          <RefreshCw size={14} className={isRefreshing ? 'spin-icon' : ''} />
          <span className="header-upload-label">{isRefreshing ? 'Syncing…' : 'Refresh'}</span>
        </button>

        {activePage !== 'upload' ? (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onQuickUpload}
          >
            <UploadCloud size={15} />
            <span className="header-upload-label">Upload CSV</span>
          </button>
        ) : null}
      </div>
    </header>
  );
}

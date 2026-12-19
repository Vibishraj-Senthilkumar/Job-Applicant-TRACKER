import React from 'react';
import {
  Briefcase,
  History,
  LayoutDashboard,
  ShieldCheck,
  UploadCloud,
  Users,
  X,
} from 'lucide-react';
import { formatNumber } from '../../utils/formatters';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'applicants', label: 'Applicants', icon: Users, countKey: 'totalApplicants' },
  { id: 'upload', label: 'Upload CSV', icon: UploadCloud },
  { id: 'history', label: 'Import History', icon: History, countKey: 'totalImports' },
];

export default function Sidebar({
  activePage,
  onNavigate,
  mobileOpen,
  onCloseMobile,
  stats,
}) {
  return (
    <>
      <div
        className={`sidebar-overlay ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark-wrap">
            <div className="brand-logo">
              <Briefcase size={19} />
            </div>
            <div>
              <div className="brand-title">TalentTrack</div>
              <div className="brand-subtitle">HR Applicant Tracker</div>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <div className="sidebar-section-label">Workspace</div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            const count = item.countKey ? stats?.[item.countKey] : null;

            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => {
                  onNavigate(item.id);
                  onCloseMobile();
                }}
              >
                <Icon size={18} />
                <span className="nav-item-label">{item.label}</span>
                {count !== null && count !== undefined ? (
                  <span className="nav-count">{formatNumber(count)}</span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-footer-card">
            <div className="sidebar-footer-title">
              <ShieldCheck size={15} color="#34d399" />
              Transactional Imports
            </div>
            <div className="sidebar-footer-text">
              Emails are normalized, deduplicated, and validated directly in Node.js + PostgreSQL.
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

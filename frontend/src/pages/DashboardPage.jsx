import React, { useState } from 'react';
import { CheckCircle2, Users, X } from 'lucide-react';
import { deleteApplicant, exportApplicantsCsv } from '../api/applicantsApi';
import { useApplicants } from '../hooks/useApplicants';
import { downloadBlob } from '../utils/downloadBlob';
import { displayValue } from '../utils/formatters';
import StatsCards from '../components/dashboard/StatsCards';
import DataQualityDetails from '../components/dashboard/DataQualityDetails';
import CsvUploadCard from '../components/upload/CsvUploadCard';
import FilterToolbar from '../components/applicants/FilterToolbar';
import ApplicantsTable from '../components/applicants/ApplicantsTable';
import Pagination from '../components/applicants/Pagination';
import ConfirmModal from '../components/common/ConfirmModal';

export default function DashboardPage({
  stats,
  cities,
  statsLoading,
  refreshKey,
  onDataChanged,
  onNavigate,
}) {
  const table = useApplicants({ initialLimit: 10, refreshKey });
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const [qualityTab, setQualityTab] = useState('duplicates');

  const openQualitySection = (tab) => {
    setQualityTab(tab);
    const el = document.getElementById('data-quality-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setNotice(null);
    try {
      const { blob, filename, rowCount } = await exportApplicantsCsv({
        search: table.debouncedSearch,
        city: table.city,
        emailStatus: 'valid',
      });
      if (rowCount === 0) {
        setNotice({
          type: 'error',
          message: 'No valid candidates match the current search and city filters.',
        });
        return;
      }
      downloadBlob(blob, filename);
      setNotice({
        type: 'success',
        message: `Exported ${rowCount} valid candidate(s) to ${filename} (invalid emails excluded).`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message: err?.message || 'Failed to export valid candidates.',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteApplicant(deleteTarget.id);
      const removedName = deleteTarget.full_name;
      setDeleteTarget(null);
      setNotice({
        type: 'success',
        message: `Removed "${removedName}" from PostgreSQL.`,
      });
      onDataChanged();
    } catch (err) {
      setDeleteError(err?.message || 'Unable to delete applicant.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <StatsCards
        stats={stats}
        loading={statsLoading}
        onViewApplicants={() => onNavigate('applicants')}
        onFilterDuplicates={() => openQualitySection('duplicates')}
        onFilterInvalidEmails={() => openQualitySection('invalid')}
      />

      {notice ? (
        <div className={`toast-notice ${notice.type === 'error' ? 'error' : ''}`} role="status">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            {notice.type === 'success' ? <CheckCircle2 size={16} /> : null}
            {notice.message}
          </span>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notification"
          >
            <X size={15} />
          </button>
        </div>
      ) : null}

      <CsvUploadCard compact onImportSuccess={onDataChanged} />

      <DataQualityDetails
        activeTab={qualityTab}
        onTabChange={setQualityTab}
        totalDuplicates={stats.totalDuplicatesRemoved}
        totalInvalidEmails={stats.invalidEmails}
        refreshKey={refreshKey}
      />

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Users size={18} color="var(--primary)" />
              Recent Applicants
            </h2>
            <p className="card-subtitle">
              Live records from PostgreSQL — rows with invalid email addresses are highlighted in red
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate('applicants')}
          >
            View Full Directory
          </button>
        </div>

        <FilterToolbar
          searchInput={table.searchInput}
          city={table.city}
          emailStatus={table.emailStatus}
          cities={cities}
          citiesLoading={statsLoading}
          isRefreshing={table.isRefreshing}
          exporting={exporting}
          totalFiltered={table.meta.total}
          hasActiveFilters={table.hasActiveFilters}
          onSearchChange={table.handleSearchChange}
          onCityChange={table.handleCityChange}
          onEmailStatusChange={table.handleEmailStatusChange}
          onClearFilters={table.clearFilters}
          onExportCsv={handleExport}
        />

        <ApplicantsTable
          applicants={table.applicants}
          loading={table.loading}
          isRefreshing={table.isRefreshing}
          error={table.error}
          hasActiveFilters={table.hasActiveFilters}
          sortBy={table.sortBy}
          sortOrder={table.sortOrder}
          onSort={table.handleSort}
          onClearFilters={table.clearFilters}
          onGoToUpload={() => onNavigate('upload')}
          onRequestDelete={(row) => {
            setDeleteError(null);
            setDeleteTarget(row);
          }}
          onRetry={table.refetch}
        />

        <Pagination
          meta={table.meta}
          onPageChange={table.setPage}
          onLimitChange={table.handleLimitChange}
          disabled={table.loading || table.isRefreshing}
        />
      </section>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Applicant Record"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.full_name}" (${displayValue(deleteTarget.email, 'blank email')}) from PostgreSQL?`
            : ''
        }
        confirmLabel="Delete Applicant"
        loading={deleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onClose={() => {
          if (!deleting) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
      />
    </>
  );
}

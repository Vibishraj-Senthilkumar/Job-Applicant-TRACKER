import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  CopyCheck,
  Search,
} from 'lucide-react';
import {
  fetchInvalidEmailRecords,
  fetchRemovedDuplicates,
} from '../../api/applicantsApi';
import { useDebounce } from '../../hooks/useDebounce';
import Badge from '../common/Badge';
import EmptyState from '../common/EmptyState';
import LoadingSpinner from '../common/LoadingSpinner';
import TableSkeleton from '../common/TableSkeleton';
import Pagination from '../applicants/Pagination';
import {
  displayValue,
  formatDateTime,
  formatEmailIssue,
  formatNumber,
} from '../../utils/formatters';

export default function DataQualityDetails({
  activeTab = 'duplicates',
  onTabChange,
  totalDuplicates = 0,
  totalInvalidEmails = 0,
  refreshKey = 0,
}) {
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);
  const [sourceFilter, setSourceFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadedTabRef = useRef(null);
  const abortRef = useRef(null);

  const handleSelectTab = (tab) => {
    if (tab === activeTab) return;
    setSearchInput('');
    setSourceFilter('all');
    setPage(1);
    onTabChange(tab);
  };

  const loadData = useCallback(async () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    if (loadedTabRef.current !== activeTab) {
      setLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setError(null);

    try {
      const response =
        activeTab === 'duplicates'
          ? await fetchRemovedDuplicates(
              {
                search: debouncedSearch,
                source: sourceFilter,
                page,
                limit,
              },
              controller.signal
            )
          : await fetchInvalidEmailRecords(
              {
                search: debouncedSearch,
                page,
                limit,
              },
              controller.signal
            );

      setRows(Array.isArray(response.data) ? response.data : []);
      if (response.meta) {
        setMeta(response.meta);
        if (response.meta.totalPages >= 1 && page > response.meta.totalPages) {
          setPage(response.meta.totalPages);
        }
      }
      loadedTabRef.current = activeTab;
    } catch (err) {
      if (err?.isCanceled || controller.signal.aborted || err?.code === 'ERR_CANCELED') {
        return;
      }
      setError(err);
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [activeTab, debouncedSearch, sourceFilter, page, limit]);

  useEffect(() => {
    loadData();
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, [loadData, refreshKey]);

  return (
    <section className="card" id="data-quality-section">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            {activeTab === 'duplicates' ? (
              <>
                <CopyCheck size={18} color="var(--warning)" />
                Duplicates Removed — Who Was Removed
              </>
            ) : (
              <>
                <AlertCircle size={18} color="var(--danger)" />
                Invalid Emails — User & Wrong Entry
              </>
            )}
          </h2>
          <p className="card-subtitle">
            {activeTab === 'duplicates'
              ? 'Every applicant skipped during CSV imports due to duplicate normalized emails'
              : 'Every stored applicant flagged with a missing or malformed email entry'}
          </p>
        </div>

        <div className="quality-tabs" role="tablist" aria-label="Data quality views">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'duplicates'}
            className={`quality-tab ${activeTab === 'duplicates' ? 'active warning' : ''}`}
            onClick={() => handleSelectTab('duplicates')}
          >
            Duplicates Removed
            <span className="quality-tab-count">{formatNumber(totalDuplicates)}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'invalid'}
            className={`quality-tab ${activeTab === 'invalid' ? 'active danger' : ''}`}
            onClick={() => handleSelectTab('invalid')}
          >
            Invalid Emails
            <span className="quality-tab-count">{formatNumber(totalInvalidEmails)}</span>
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="toolbar-filters">
          <div className="search-input-wrap">
            <Search size={16} className="search-icon" />
            <input
              type="search"
              className="text-input"
              placeholder={
                activeTab === 'duplicates'
                  ? 'Search removed applicant, email, role, or city…'
                  : 'Search applicant, entered email ID, or role…'
              }
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              aria-label="Search data quality records"
            />
          </div>

          {activeTab === 'duplicates' ? (
            <select
              className="select-input"
              value={sourceFilter}
              onChange={(e) => {
                setSourceFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter duplicates by source"
            >
              <option value="all">All Duplicate Sources</option>
              <option value="in_file">Duplicate in File</option>
              <option value="in_database">Already in DB</option>
            </select>
          ) : null}
        </div>

        <div className="toolbar-actions">
          {isRefreshing ? (
            <span className="fetching-chip">
              <LoadingSpinner size={12} label="Updating…" />
            </span>
          ) : null}
        </div>
      </div>

      {error && !loading ? (
        <div style={{ padding: '22px' }}>
          <div className="alert alert-error" style={{ marginTop: 0 }}>
            <AlertTriangle size={18} style={{ flexShrink: 0 }} />
            <div className="alert-content">
              <div className="alert-title">
                <span>
                  {activeTab === 'duplicates'
                    ? 'Unable to load removed duplicates'
                    : 'Unable to load invalid emails'}
                </span>
                {error.code ? <span className="alert-code">{error.code}</span> : null}
              </div>
              <p className="alert-message">{error.message}</p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={loadData}
                style={{ marginTop: '10px' }}
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      ) : !loading && rows.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title={
            activeTab === 'duplicates'
              ? 'No duplicate applicants removed yet'
              : 'No invalid email entries found'
          }
          description={
            activeTab === 'duplicates'
              ? 'When duplicate emails are detected inside an uploaded CSV or against PostgreSQL, the removed applicants will be listed here.'
              : 'All stored applicants currently have valid email addresses.'
          }
        />
      ) : (
        <>
          <div className="table-wrap">
            {isRefreshing ? (
              <div className="table-refresh-bar" aria-hidden="true">
                <div className="table-refresh-bar-inner" />
              </div>
            ) : null}

            {activeTab === 'duplicates' ? (
              <table className={`data-table ${isRefreshing ? 'table-updating' : ''}`}>
                <thead>
                  <tr>
                    <th>Removed Applicant</th>
                    <th>Duplicate Email</th>
                    <th>Job Role</th>
                    <th>City</th>
                    <th>Reason</th>
                    <th>Source File</th>
                    <th>Removed At</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <TableSkeleton rows={4} columns={7} />
                  ) : (
                    rows.map((row) => (
                      <tr key={row.id} className="row-duplicate-removed">
                        <td style={{ fontWeight: 600 }}>{displayValue(row.full_name)}</td>
                        <td
                          style={{
                            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                            fontSize: '12.5px',
                            color: '#92400e',
                            fontWeight: 600,
                          }}
                        >
                          {displayValue(row.email || row.email_normalized)}
                        </td>
                        <td>{displayValue(row.job_role)}</td>
                        <td>{displayValue(row.city)}</td>
                        <td>
                          <Badge variant={row.duplicate_source === 'in_file' ? 'warning' : 'info'}>
                            {row.duplicate_source === 'in_file'
                              ? 'Duplicate in file'
                              : 'Already in DB'}
                          </Badge>
                        </td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: '12.5px' }}>
                          {displayValue(row.file_name)}
                        </td>
                        <td style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {formatDateTime(row.created_at)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            ) : (
              <table className={`data-table ${isRefreshing ? 'table-updating' : ''}`}>
                <thead>
                  <tr>
                    <th>Applicant (User)</th>
                    <th>Entered Email ID</th>
                    <th>Issue Found</th>
                    <th>Job Role</th>
                    <th>City</th>
                    <th>Added At</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <TableSkeleton rows={4} columns={6} />
                  ) : (
                    rows.map((row) => (
                      <tr key={row.id} className="row-invalid-email">
                        <td style={{ fontWeight: 600 }}>{displayValue(row.full_name)}</td>
                        <td>
                          <span className="email-invalid-text">
                            <AlertTriangle size={14} />
                            <span
                              style={{
                                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                fontSize: '12.5px',
                              }}
                            >
                              {displayValue(row.email, '(empty / not provided)')}
                            </span>
                          </span>
                        </td>
                        <td>
                          <Badge variant="danger">{formatEmailIssue(row.email_issue)}</Badge>
                        </td>
                        <td>{displayValue(row.job_role)}</td>
                        <td>{displayValue(row.city)}</td>
                        <td style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {formatDateTime(row.created_at)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>

          {activeTab === 'duplicates' &&
          !loading &&
          !debouncedSearch &&
          sourceFilter === 'all' &&
          totalDuplicates > meta.total ? (
            <div className="summary-detail-footnote">
              Showing <strong>{formatNumber(meta.total)}</strong> tracked record(s) out of{' '}
              <strong>{formatNumber(totalDuplicates)}</strong> total duplicates removed.{' '}
              {formatNumber(totalDuplicates - meta.total)} duplicate(s) came from an earlier
              import before per-applicant duplicate tracking was enabled.
            </div>
          ) : null}

          <Pagination
            meta={meta}
            onPageChange={setPage}
            onLimitChange={(newLimit) => {
              setLimit(newLimit);
              setPage(1);
            }}
            disabled={loading || isRefreshing}
          />
        </>
      )}
    </section>
  );
}

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, History, UploadCloud } from 'lucide-react';
import { fetchImportHistory } from '../api/importsApi';
import { formatDateTime, formatNumber } from '../utils/formatters';
import Badge from '../components/common/Badge';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import TableSkeleton from '../components/common/TableSkeleton';
import Pagination from '../components/applicants/Pagination';

export default function ImportHistoryPage({ refreshKey, onNavigate }) {
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const hasLoadedRef = useRef(false);

  const loadHistory = useCallback(async () => {
    if (!hasLoadedRef.current) {
      setLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setError(null);

    try {
      const response = await fetchImportHistory({ page, limit });
      setLogs(Array.isArray(response.data) ? response.data : []);
      if (response.meta) {
        setMeta(response.meta);
        if (response.meta.totalPages >= 1 && page > response.meta.totalPages) {
          setPage(response.meta.totalPages);
        }
      }
      hasLoadedRef.current = true;
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [page, limit]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory, refreshKey]);

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            <History size={18} color="var(--primary)" />
            CSV Import Audit Log
          </h2>
          <p className="card-subtitle">
            Every CSV upload batch with exact duplicate removal and invalid email counts
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {isRefreshing ? (
            <span className="fetching-chip">
              <LoadingSpinner size={12} label="Refreshing…" />
            </span>
          ) : null}
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onNavigate('upload')}
          >
            <UploadCloud size={14} />
            New Import
          </button>
        </div>
      </div>

      {error && !loading ? (
        <div style={{ padding: '24px' }}>
          <div className="alert alert-error" style={{ marginTop: 0 }}>
            <AlertTriangle size={18} />
            <div className="alert-content">
              <div className="alert-title">
                <span>Unable to load import history</span>
                {error.code ? <span className="alert-code">{error.code}</span> : null}
              </div>
              <p className="alert-message">{error.message}</p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={loadHistory}
                style={{ marginTop: '10px' }}
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      ) : !loading && logs.length === 0 ? (
        <EmptyState
          icon={History}
          title="No CSV imports recorded yet"
          description="Upload your first CSV file to track processed rows, duplicate email removals, and invalid addresses."
          action={
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onNavigate('upload')}
            >
              <UploadCloud size={15} />
              Upload CSV
            </button>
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
            <table className={`data-table ${isRefreshing ? 'table-updating' : ''}`}>
              <thead>
                <tr>
                  <th>File Name</th>
                  <th>Total Rows</th>
                  <th>Inserted</th>
                  <th>Dup. (In File)</th>
                  <th>Dup. (In DB)</th>
                  <th>Total Duplicates</th>
                  <th>Invalid Emails</th>
                  <th>Status</th>
                  <th>Imported At</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <TableSkeleton rows={5} columns={9} />
                ) : (
                  logs.map((log) => (
                    <tr key={log.id}>
                      <td style={{ fontWeight: 600 }}>{log.file_name}</td>
                      <td>{formatNumber(log.total_rows)}</td>
                      <td>
                        <span style={{ color: 'var(--success)', fontWeight: 700 }}>
                          {formatNumber(log.inserted_count)}
                        </span>
                      </td>
                      <td>{formatNumber(log.duplicate_in_file_count)}</td>
                      <td>{formatNumber(log.duplicate_in_db_count)}</td>
                      <td>
                        <Badge variant={log.total_duplicate_count > 0 ? 'warning' : 'neutral'}>
                          {formatNumber(log.total_duplicate_count)}
                        </Badge>
                      </td>
                      <td>
                        <Badge variant={log.invalid_email_count > 0 ? 'danger' : 'success'}>
                          {formatNumber(log.invalid_email_count)}
                        </Badge>
                      </td>
                      <td>
                        <Badge variant={log.status === 'completed' ? 'success' : 'info'}>
                          {log.status}
                        </Badge>
                      </td>
                      <td style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {formatDateTime(log.created_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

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

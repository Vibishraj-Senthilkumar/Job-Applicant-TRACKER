import React from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Inbox,
  SearchX,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import Badge from '../common/Badge';
import EmptyState from '../common/EmptyState';
import TableSkeleton from '../common/TableSkeleton';
import {
  displayValue,
  formatEmailIssue,
  formatShortDate,
} from '../../utils/formatters';

function getStatusVariant(status) {
  switch (String(status || '').toLowerCase()) {
    case 'shortlisted':
      return 'success';
    case 'interview':
      return 'info';
    case 'hired':
      return 'indigo';
    case 'rejected':
      return 'danger';
    case 'reviewed':
      return 'warning';
    default:
      return 'neutral';
  }
}

export default function ApplicantsTable({
  applicants,
  loading,
  isRefreshing,
  error,
  hasActiveFilters,
  sortBy,
  sortOrder,
  onSort,
  onClearFilters,
  onGoToUpload,
  onRequestDelete,
  onRetry,
}) {
  const renderSortIcon = (column) => {
    if (sortBy !== column) {
      return <ArrowUpDown size={13} style={{ opacity: 0.45 }} />;
    }
    return sortOrder === 'asc' ? <ArrowUp size={13} /> : <ArrowDown size={13} />;
  };

  if (error && !loading) {
    return (
      <div style={{ padding: '24px' }}>
        <div className="alert alert-error" style={{ marginTop: 0 }}>
          <AlertTriangle size={18} style={{ flexShrink: 0 }} />
          <div className="alert-content">
            <div className="alert-title">
              <span>Unable to load applicants</span>
              {error.code ? <span className="alert-code">{error.code}</span> : null}
            </div>
            <p className="alert-message">{error.message}</p>
            {onRetry ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onRetry}
                style={{ marginTop: '10px' }}
              >
                Try Again
              </button>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  if (!loading && applicants.length === 0) {
    if (hasActiveFilters) {
      return (
        <EmptyState
          icon={SearchX}
          title="No matching applicants found"
          description="Try adjusting your search query, city filter, or email validity filter."
          action={
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClearFilters}>
              Clear All Filters
            </button>
          }
        />
      );
    }

    return (
      <EmptyState
        icon={Inbox}
        title="No applicants in PostgreSQL yet"
        description="Upload a CSV file to validate columns, remove duplicate emails, and populate your HR dashboard with real records."
        action={
          onGoToUpload ? (
            <button type="button" className="btn btn-primary btn-sm" onClick={onGoToUpload}>
              <UploadCloud size={15} />
              Upload First CSV
            </button>
          ) : null
        }
      />
    );
  }

  return (
    <div className="table-wrap">
      {isRefreshing ? (
        <div className="table-refresh-bar" aria-hidden="true">
          <div className="table-refresh-bar-inner" />
        </div>
      ) : null}

      <table className={`data-table ${isRefreshing ? 'table-updating' : ''}`}>
        <thead>
          <tr>
            <th>
              <button type="button" className="sort-btn" onClick={() => onSort('full_name')}>
                Applicant {renderSortIcon('full_name')}
              </button>
            </th>
            <th>
              <button type="button" className="sort-btn" onClick={() => onSort('email')}>
                Email Address {renderSortIcon('email')}
              </button>
            </th>
            <th>
              <button type="button" className="sort-btn" onClick={() => onSort('job_role')}>
                Job Role {renderSortIcon('job_role')}
              </button>
            </th>
            <th>
              <button type="button" className="sort-btn" onClick={() => onSort('city')}>
                City {renderSortIcon('city')}
              </button>
            </th>
            <th>Phone</th>
            <th>
              <button type="button" className="sort-btn" onClick={() => onSort('status')}>
                Status {renderSortIcon('status')}
              </button>
            </th>
            <th>
              <button type="button" className="sort-btn" onClick={() => onSort('created_at')}>
                Added {renderSortIcon('created_at')}
              </button>
            </th>
            <th style={{ width: '56px', textAlign: 'right' }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <TableSkeleton rows={6} columns={8} />
          ) : (
            applicants.map((applicant) => {
              const isInvalidEmail = !applicant.is_email_valid;
              return (
                <tr
                  key={applicant.id}
                  className={isInvalidEmail ? 'row-invalid-email' : undefined}
                >
                  <td>
                    <div className="applicant-name-cell">{applicant.full_name}</div>
                    {applicant.skills ? (
                      <div className="applicant-sub" title={applicant.skills}>
                        {applicant.skills.length > 42
                          ? `${applicant.skills.slice(0, 42)}…`
                          : applicant.skills}
                      </div>
                    ) : applicant.experience_years !== null &&
                      applicant.experience_years !== undefined ? (
                      <div className="applicant-sub">{applicant.experience_years} yrs exp.</div>
                    ) : null}
                  </td>

                  <td>
                    <div className="email-cell">
                      {isInvalidEmail ? (
                        <>
                          <span className="email-invalid-text" title={`Entered email ID: ${displayValue(applicant.email, '(empty / not provided)')}`}>
                            <AlertTriangle size={14} />
                            <span
                              style={{
                                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                fontSize: '12.5px',
                              }}
                            >
                              {displayValue(applicant.email, '(empty / not provided)')}
                            </span>
                          </span>
                          <span className="email-issue-hint">
                            {formatEmailIssue(applicant.email_issue)}
                          </span>
                        </>
                      ) : (
                        <span className="email-valid-text">{applicant.email}</span>
                      )}
                    </div>
                  </td>

                  <td>
                    <span style={{ fontWeight: 500 }}>{applicant.job_role}</span>
                  </td>

                  <td>{applicant.city}</td>

                  <td style={{ color: 'var(--text-secondary)' }}>
                    {displayValue(applicant.phone)}
                  </td>

                  <td>
                    <Badge variant={getStatusVariant(applicant.status)}>
                      {applicant.status || 'New'}
                    </Badge>
                  </td>

                  <td style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    {formatShortDate(applicant.created_at)}
                  </td>

                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onRequestDelete(applicant)}
                      title={`Delete ${applicant.full_name}`}
                      aria-label={`Delete ${applicant.full_name}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

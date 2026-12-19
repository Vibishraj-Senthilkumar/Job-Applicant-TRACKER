import React from 'react';
import { AlertTriangle, CheckCircle2, CopyX, X } from 'lucide-react';
import Badge from '../common/Badge';
import {
  displayValue,
  formatDateTime,
  formatEmailIssue,
  formatNumber,
} from '../../utils/formatters';

export default function ImportSummaryCard({ summary, onDismiss }) {
  if (!summary) return null;

  const removedDuplicates = Array.isArray(summary.removedDuplicates)
    ? summary.removedDuplicates
    : [];
  const invalidEmails = Array.isArray(summary.invalidEmails)
    ? summary.invalidEmails
    : [];

  return (
    <div className="summary-card" role="status" aria-live="polite">
      <div className="summary-header">
        <div className="summary-title">
          <CheckCircle2 size={18} />
          <span>Import Completed — {summary.fileName}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '12px', color: '#047857' }}>
            {formatDateTime(summary.createdAt)}
          </span>
          {onDismiss ? (
            <button
              type="button"
              className="icon-btn"
              onClick={onDismiss}
              aria-label="Dismiss import summary"
              style={{ color: '#065f46' }}
            >
              <X size={16} />
            </button>
          ) : null}
        </div>
      </div>

      <div className="summary-metrics">
        <div className="summary-metric">
          <div className="summary-metric-label">Total Rows</div>
          <div className="summary-metric-value">{formatNumber(summary.totalRows)}</div>
        </div>
        <div className="summary-metric">
          <div className="summary-metric-label">Inserted Clean</div>
          <div className="summary-metric-value success">
            {formatNumber(summary.insertedCount)}
          </div>
        </div>
        <div className="summary-metric">
          <div className="summary-metric-label">Total Duplicates</div>
          <div className="summary-metric-value warning">
            {formatNumber(summary.totalDuplicateCount)}
          </div>
        </div>
        <div className="summary-metric">
          <div className="summary-metric-label">In-File / In-DB</div>
          <div className="summary-metric-value" style={{ fontSize: '16px', paddingTop: '4px' }}>
            {formatNumber(summary.duplicateInFileCount)} / {formatNumber(summary.duplicateInDbCount)}
          </div>
        </div>
        <div className="summary-metric">
          <div className="summary-metric-label">Invalid Emails</div>
          <div className="summary-metric-value danger">
            {formatNumber(summary.invalidEmailCount)}
          </div>
        </div>
      </div>

      {removedDuplicates.length > 0 ? (
        <div className="summary-detail-box">
          <div className="summary-detail-title warning">
            <CopyX size={15} />
            <span>
              Duplicates Removed — Who Was Removed ({formatNumber(summary.totalDuplicateCount)})
            </span>
          </div>
          <div className="summary-detail-table-wrap">
            <table className="mini-detail-table">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Duplicate Email</th>
                  <th>Job Role</th>
                  <th>City</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {removedDuplicates.map((row, idx) => (
                  <tr key={`${row.email_normalized}-${row.duplicate_source}-${idx}`}>
                    <td style={{ fontWeight: 600 }}>{displayValue(row.full_name)}</td>
                    <td style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '12px' }}>
                      {displayValue(row.email || row.email_normalized)}
                    </td>
                    <td>{displayValue(row.job_role)}</td>
                    <td>{displayValue(row.city)}</td>
                    <td>
                      <Badge variant={row.duplicate_source === 'in_file' ? 'warning' : 'info'}>
                        {row.duplicate_source === 'in_file' ? 'Duplicate in file' : 'Already in DB'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {summary.totalDuplicateCount > removedDuplicates.length ? (
            <div className="summary-detail-footnote">
              Showing first {removedDuplicates.length} of {formatNumber(summary.totalDuplicateCount)} removed duplicates. View the full list in the Duplicates Removed panel below.
            </div>
          ) : null}
        </div>
      ) : null}

      {invalidEmails.length > 0 ? (
        <div className="summary-detail-box danger">
          <div className="summary-detail-title danger">
            <AlertTriangle size={15} />
            <span>
              Invalid Emails — User & Wrong Entry ({formatNumber(summary.invalidEmailCount)})
            </span>
          </div>
          <div className="summary-detail-table-wrap">
            <table className="mini-detail-table">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Entered Email ID</th>
                  <th>Issue</th>
                  <th>Job Role</th>
                  <th>City</th>
                </tr>
              </thead>
              <tbody>
                {invalidEmails.map((row, idx) => (
                  <tr key={`${row.id || row.full_name}-${idx}`}>
                    <td style={{ fontWeight: 600 }}>{displayValue(row.full_name)}</td>
                    <td className="wrong-entry-cell">
                      {displayValue(row.email, '(empty / not provided)')}
                    </td>
                    <td>
                      <Badge variant="danger">{formatEmailIssue(row.email_issue)}</Badge>
                    </td>
                    <td>{displayValue(row.job_role)}</td>
                    <td>{displayValue(row.city)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {summary.invalidEmailCount > invalidEmails.length ? (
            <div className="summary-detail-footnote">
              Showing first {invalidEmails.length} of {formatNumber(summary.invalidEmailCount)} invalid email records. View the full list in the Invalid Emails panel below.
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

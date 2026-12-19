import React from 'react';
import { FileCheck2, ShieldCheck } from 'lucide-react';
import CsvUploadCard from '../components/upload/CsvUploadCard';
import Badge from '../components/common/Badge';

const COLUMN_SPECS = [
  { name: 'full_name', required: true, desc: 'Applicant full name (aliases: name, candidate_name)' },
  { name: 'email', required: true, desc: 'Email address (normalized, deduplicated & validated)' },
  { name: 'job_role', required: true, desc: 'Target role (aliases: role, position, job_title)' },
  { name: 'city', required: true, desc: 'Applicant city (aliases: location, town)' },
  { name: 'phone', required: false, desc: 'Contact phone number (alias: mobile, phone_number)' },
  { name: 'experience_years', required: false, desc: 'Numeric years of experience (0–80)' },
  { name: 'skills', required: false, desc: 'Comma-separated or text list of skills' },
  { name: 'status', required: false, desc: 'New, Reviewed, Shortlisted, Interview, Hired, Rejected' },
];

export default function UploadPage({ onDataChanged, onNavigate }) {
  return (
    <>
      <CsvUploadCard onImportSuccess={onDataChanged} />

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <FileCheck2 size={18} color="var(--primary)" />
              Expected CSV Column Specification
            </h2>
            <p className="card-subtitle">
              Column names are matched case-insensitively with whitespace trimmed
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate('history')}
          >
            View Import History
          </button>
        </div>

        <div className="card-body">
          <div className="spec-grid">
            {COLUMN_SPECS.map((col) => (
              <div key={col.name} className="spec-item">
                <div className="spec-item-name">
                  <span>{col.name}</span>
                  <Badge variant={col.required ? 'indigo' : 'neutral'}>
                    {col.required ? 'Required' : 'Optional'}
                  </Badge>
                </div>
                <div className="spec-item-desc">{col.desc}</div>
              </div>
            ))}
          </div>

          <div
            style={{
              marginTop: '16px',
              padding: '12px 14px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--info-soft)',
              border: '1px solid var(--info-border)',
              color: '#075985',
              fontSize: '12.5px',
              display: 'flex',
              gap: '10px',
              alignItems: 'flex-start',
            }}
          >
            <ShieldCheck size={17} style={{ flexShrink: 0, marginTop: '1px' }} />
            <div>
              <strong>How duplicates & invalid emails are handled:</strong> All emails are
              normalized (trimmed and lowercased) in a dedicated backend utility before duplicate
              comparison. Duplicate emails found inside the CSV or already stored in PostgreSQL
              are automatically skipped and counted accurately inside a single database
              transaction. Records with malformed or missing emails are stored with a warning flag
              so HR can review and fix them from the dashboard.
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

import React from 'react';
import LoadingSpinner from '../common/LoadingSpinner';

export default function UploadProgressBanner({ phase = 'uploading', percent = 0, fileName = '' }) {
  const isProcessing = phase === 'processing' || percent >= 100;

  return (
    <div className="upload-progress-banner" role="status" aria-live="polite">
      <div className="upload-progress-top">
        <div className="upload-progress-label">
          <LoadingSpinner size={15} thickness={2.5} />
          <span>
            {isProcessing
              ? 'Processing CSV on server…'
              : `Uploading ${fileName || 'CSV file'}…`}
          </span>
        </div>
        <span className="upload-progress-percent">
          {isProcessing ? 'Validating' : `${percent}%`}
        </span>
      </div>

      <div className="progress-track">
        <div
          className={`progress-fill ${isProcessing ? 'indeterminate' : ''}`}
          style={{ width: `${Math.max(6, Math.min(100, percent))}%` }}
        />
      </div>

      <div className="upload-progress-hint">
        {isProcessing
          ? 'Validating columns, normalizing & deduplicating emails, and committing clean records inside a PostgreSQL transaction.'
          : 'Transferring CSV file securely to the Node.js backend.'}
      </div>
    </div>
  );
}

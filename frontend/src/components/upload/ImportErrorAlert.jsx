import React from 'react';
import { AlertOctagon, X } from 'lucide-react';

export default function ImportErrorAlert({ error, onDismiss }) {
  if (!error) return null;

  const details = Array.isArray(error.details)
    ? error.details
    : error.details && typeof error.details === 'object'
      ? Object.entries(error.details)
          .filter(([, val]) => val !== null && val !== undefined && val !== '')
          .map(([key, val]) => `${key}: ${val}`)
      : [];

  return (
    <div className="alert alert-error" role="alert">
      <AlertOctagon size={19} style={{ flexShrink: 0, marginTop: '1px' }} />
      <div className="alert-content">
        <div className="alert-title">
          <span>CSV Import Failed</span>
          {error.code ? <span className="alert-code">{error.code}</span> : null}
        </div>
        <p className="alert-message">{error.message}</p>
        {details.length > 0 ? (
          <ul className="alert-list">
            {details.map((item, idx) => (
              <li key={`${item}-${idx}`}>{item}</li>
            ))}
          </ul>
        ) : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          className="icon-btn"
          onClick={onDismiss}
          aria-label="Dismiss error"
          style={{ color: '#991b1b' }}
        >
          <X size={16} />
        </button>
      ) : null}
    </div>
  );
}

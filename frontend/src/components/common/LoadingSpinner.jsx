import React from 'react';

export default function LoadingSpinner({ size = 16, thickness = 2, label = '', className = '' }) {
  return (
    <span className={`inline-loading ${className}`} role="status" aria-live="polite">
      <span
        className="spinner"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderWidth: `${thickness}px`,
        }}
        aria-hidden="true"
      />
      {label ? <span>{label}</span> : null}
    </span>
  );
}

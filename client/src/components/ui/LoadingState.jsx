import React from 'react';

export default function LoadingState({
  message = 'Loading records from the server…',
}) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <p style={{ margin: 0, fontWeight: 600, color: 'var(--text-muted)' }}>
        {message}
      </p>
    </div>
  );
}

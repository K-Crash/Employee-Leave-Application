import React from 'react';

export default function EmptyState({
  title = 'No records found',
  message = 'There are no items matching your current criteria.',
  action,
}) {
  return (
    <div className="state-box">
      <div
        style={{ fontSize: '2rem', marginBottom: '0.5rem' }}
        aria-hidden="true"
      >
        📂
      </div>
      <h3 style={{ marginBottom: '0.35rem', color: 'var(--cvsu-green-900)' }}>
        {title}
      </h3>
      <p className="text-muted" style={{ maxWidth: '480px', margin: '0 auto 1rem auto' }}>
        {message}
      </p>
      {action && <div>{action}</div>}
    </div>
  );
}

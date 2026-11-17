import React from 'react';
import Button from './Button';

export default function ErrorState({
  title = 'Unable to load data',
  message = 'An error occurred while communicating with the server.',
  onRetry,
}) {
  return (
    <div className="state-box state-box--error" role="alert">
      <div
        style={{ fontSize: '2rem', marginBottom: '0.5rem' }}
        aria-hidden="true"
      >
        ⚠
      </div>
      <h3 style={{ marginBottom: '0.35rem', color: 'var(--danger)' }}>{title}</h3>
      <p style={{ maxWidth: '520px', margin: '0 auto 1rem auto' }}>{message}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Try Again
        </Button>
      )}
    </div>
  );
}

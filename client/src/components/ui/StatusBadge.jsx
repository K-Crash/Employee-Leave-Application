import React from 'react';

export default function StatusBadge({ status }) {
  const normalized = String(status || 'Pending');

  if (normalized === 'Approved') {
    return (
      <span className="status-badge status-badge--approved">
        <span aria-hidden="true">✔</span>
        <span>Approved</span>
      </span>
    );
  }

  if (normalized === 'Rejected') {
    return (
      <span className="status-badge status-badge--rejected">
        <span aria-hidden="true">✖</span>
        <span>Rejected</span>
      </span>
    );
  }

  return (
    <span className="status-badge status-badge--pending">
      <span aria-hidden="true">⏳</span>
      <span>Pending</span>
    </span>
  );
}

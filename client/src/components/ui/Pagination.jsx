import React from 'react';
import Button from './Button';

export default function Pagination({ page, totalPages, total, onChange }) {
  if (!totalPages || totalPages <= 1) return null;

  return (
    <nav className="pagination no-print" aria-label="Pagination">
      <div className="text-muted" style={{ fontSize: '0.88rem' }}>
        Page <strong>{page}</strong> of <strong>{totalPages}</strong>
        {typeof total === 'number' ? ` (${total} total records)` : ''}
      </div>
      <div className="pagination__controls">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          ← Previous
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
        >
          Next →
        </Button>
      </div>
    </nav>
  );
}

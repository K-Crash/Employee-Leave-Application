import React from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../ui/StatusBadge';
import { formatDate } from './dateFormatters';

export default function LeaveApplicationCard({
  application,
  to,
  showApplicant = false,
}) {
  if (!application) return null;

  const leaveName =
    application.leaveType && application.leaveType.typeName
      ? application.leaveType.typeName
      : 'Leave Application';

  const targetPath = to || `/applications/${application._id}`;

  return (
    <article
      className="card"
      style={{ marginBottom: '0.85rem', padding: '1rem 1.15rem' }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '0.75rem',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h3 style={{ fontSize: '1rem', marginBottom: '0.25rem' }}>
            <Link to={targetPath}>{leaveName}</Link>
          </h3>
          {showApplicant && application.applicant && (
            <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>
              {application.applicant.name} ·{' '}
              <span className="text-muted">
                {application.applicant.department}
              </span>
            </div>
          )}
          <div className="text-muted" style={{ fontSize: '0.85rem' }}>
            {formatDate(application.startDate)} – {formatDate(application.endDate)}{' '}
            ({application.numberOfDays} working day
            {application.numberOfDays === 1 ? '' : 's'})
          </div>
        </div>
        <StatusBadge status={application.status} />
      </div>

      <p
        style={{
          margin: '0.6rem 0',
          fontSize: '0.9rem',
          color: 'var(--text)',
        }}
      >
        {application.reason}
      </p>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.5rem',
          fontSize: '0.82rem',
        }}
      >
        <span className="text-muted">
          Filed {formatDate(application.createdAt)}
          {application.documentURL ? ' · 📎 Attachment' : ''}
        </span>
        <Link to={targetPath} className="btn btn--secondary btn--sm">
          View Details →
        </Link>
      </div>
    </article>
  );
}

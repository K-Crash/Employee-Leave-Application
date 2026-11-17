import React from 'react';
import { Link } from 'react-router-dom';
import ResponsiveTable from '../ui/ResponsiveTable';
import StatusBadge from '../ui/StatusBadge';
import { formatDate } from './dateFormatters';

export default function LeaveApplicationTable({
  items = [],
  basePath = '/applications',
  showApplicant = false,
}) {
  const headers = showApplicant
    ? [
        'Employee',
        'Department',
        'Leave Type',
        'Dates',
        'Working Days',
        'Status',
        'Filed On',
        'Actions',
      ]
    : [
        'Leave Type',
        'Dates',
        'Working Days',
        'Attachment',
        'Status',
        'Filed On',
        'Actions',
      ];

  return (
    <ResponsiveTable headers={headers}>
      {items.map((app) => {
        const leaveName =
          app.leaveType && app.leaveType.typeName
            ? app.leaveType.typeName
            : 'Leave';
        const detailLink = `${basePath}/${app._id}`;

        return (
          <tr key={app._id}>
            {showApplicant && (
              <>
                <td data-label="Employee">
                  <strong>
                    {app.applicant ? app.applicant.name : 'Unknown'}
                  </strong>
                  {app.applicant && app.applicant.position && (
                    <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                      {app.applicant.position}
                    </div>
                  )}
                </td>
                <td data-label="Department">
                  {app.applicant ? app.applicant.department : '—'}
                </td>
              </>
            )}

            <td data-label="Leave Type">
              <strong>{leaveName}</strong>
            </td>

            <td data-label="Dates">
              {formatDate(app.startDate)} – {formatDate(app.endDate)}
            </td>

            <td data-label="Working Days">
              {app.numberOfDays} day{app.numberOfDays === 1 ? '' : 's'}
            </td>

            {!showApplicant && (
              <td data-label="Attachment">
                {app.documentURL ? (
                  <span title={app.originalDocumentName || 'Document'}>
                    📎 Attached
                  </span>
                ) : (
                  <span className="text-muted">None</span>
                )}
              </td>
            )}

            <td data-label="Status">
              <StatusBadge status={app.status} />
            </td>

            <td data-label="Filed On">{formatDate(app.createdAt)}</td>

            <td data-label="Actions">
              <div className="table-actions">
                <Link to={detailLink} className="btn btn--secondary btn--sm">
                  {showApplicant && app.status === 'Pending'
                    ? 'Review'
                    : 'View'}
                </Link>
                {!showApplicant && app.status === 'Pending' && (
                  <Link
                    to={`${detailLink}/edit`}
                    className="btn btn--primary btn--sm"
                  >
                    Edit
                  </Link>
                )}
              </div>
            </td>
          </tr>
        );
      })}
    </ResponsiveTable>
  );
}

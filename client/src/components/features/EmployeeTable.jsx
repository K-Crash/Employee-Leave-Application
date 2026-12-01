import React from 'react';
import { Link } from 'react-router-dom';
import ResponsiveTable from '../ui/ResponsiveTable';
import Button from '../ui/Button';
import { formatDate } from './dateFormatters';

export function renderAccountStatusBadge(user) {
  const status = user?.accountStatus || 'Approved';
  if (status === 'Pending Verification') {
    return (
      <span className="status-badge status-badge--pending">
        ⏳ Pending Verification
      </span>
    );
  }
  if (status === 'Rejected') {
    return (
      <span className="status-badge status-badge--rejected">
        ✖ Rejected
      </span>
    );
  }
  if (user?.isActive) {
    return (
      <span className="status-badge status-badge--approved">
        ✔ Approved
      </span>
    );
  }
  return (
    <span className="status-badge status-badge--rejected">
      ✖ Inactive
    </span>
  );
}

export default function EmployeeTable({
  users = [],
  currentUserId,
  onToggleActive,
  onApproveAccount,
  onRejectAccount,
  onDelete,
}) {
  const headers = [
    'Name & Email',
    'Sex',
    'Department',
    'Position',
    'Role',
    'Account Status',
    'Created',
    'Actions',
  ];

  return (
    <ResponsiveTable headers={headers}>
      {users.map((u) => {
        const isSelf = String(u._id) === String(currentUserId);
        const status = u.accountStatus || 'Approved';
        const isPendingVerification = status === 'Pending Verification';

        return (
          <tr key={u._id}>
            <td data-label="Name & Email">
              <Link to={`/admin/employees/${u._id}`}>
                <strong>{u.name}</strong>
              </Link>
              <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                {u.email}
              </div>
            </td>
            <td data-label="Sex">
              {u.sex || <span className="text-muted">Not Set</span>}
            </td>
            <td data-label="Department">{u.department || '—'}</td>
            <td data-label="Position">{u.position || '—'}</td>
            <td data-label="Role">
              <span className="role-badge">{u.role}</span>
            </td>
            <td data-label="Account Status">{renderAccountStatusBadge(u)}</td>
            <td data-label="Created">{formatDate(u.created_at)}</td>
            <td data-label="Actions">
              <div className="table-actions">
                <Link
                  to={`/admin/employees/${u._id}`}
                  className="btn btn--secondary btn--sm"
                >
                  View
                </Link>
                <Link
                  to={`/admin/employees/${u._id}/edit`}
                  className="btn btn--secondary btn--sm"
                >
                  Edit
                </Link>
                {!isSelf && isPendingVerification && onApproveAccount && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => onApproveAccount(u)}
                  >
                    ✔ Approve
                  </Button>
                )}
                {!isSelf && isPendingVerification && onRejectAccount && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => onRejectAccount(u)}
                  >
                    ✖ Reject
                  </Button>
                )}
                {!isSelf &&
                  !isPendingVerification &&
                  status === 'Approved' &&
                  onToggleActive && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onToggleActive(u)}
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                  )}
                {!isSelf && onDelete && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => onDelete(u)}
                  >
                    Delete
                  </Button>
                )}
              </div>
            </td>
          </tr>
        );
      })}
    </ResponsiveTable>
  );
}

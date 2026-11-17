import React from 'react';
import { Link } from 'react-router-dom';
import ResponsiveTable from '../ui/ResponsiveTable';
import Button from '../ui/Button';
import { formatDate } from './dateFormatters';

export default function EmployeeTable({
  users = [],
  currentUserId,
  onToggleActive,
  onDelete,
}) {
  const headers = [
    'Name & Email',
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
            <td data-label="Department">{u.department || '—'}</td>
            <td data-label="Position">{u.position || '—'}</td>
            <td data-label="Role">
              <span className="role-badge">{u.role}</span>
            </td>
            <td data-label="Account Status">
              {u.isActive ? (
                <span className="status-badge status-badge--approved">
                  ✔ Active
                </span>
              ) : (
                <span className="status-badge status-badge--rejected">
                  ✖ Inactive
                </span>
              )}
            </td>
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
                {!isSelf && onToggleActive && (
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

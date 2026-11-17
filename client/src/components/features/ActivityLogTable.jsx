import React from 'react';
import ResponsiveTable from '../ui/ResponsiveTable';
import { formatDateTime } from './dateFormatters';

export default function ActivityLogTable({ items = [] }) {
  const headers = [
    'Timestamp',
    'Action',
    'Actor',
    'Role',
    'Entity',
    'Details',
    'IP Address',
  ];

  return (
    <ResponsiveTable headers={headers}>
      {items.map((log) => (
        <tr key={log._id}>
          <td data-label="Timestamp" style={{ whiteSpace: 'nowrap' }}>
            {formatDateTime(log.createdAt)}
          </td>
          <td data-label="Action">
            <span className="role-badge">{log.action}</span>
          </td>
          <td data-label="Actor">
            <strong>{log.userName || 'Anonymous'}</strong>
          </td>
          <td data-label="Role">{log.role}</td>
          <td data-label="Entity">{log.entity || '—'}</td>
          <td data-label="Details">{log.details}</td>
          <td data-label="IP Address">{log.ip || '—'}</td>
        </tr>
      ))}
    </ResponsiveTable>
  );
}

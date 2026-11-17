import React, { useState } from 'react';
import {
  listLeaveTypesApi,
  createLeaveTypeApi,
  updateLeaveTypeApi,
  deleteLeaveTypeApi,
} from '../../api/leaveTypes';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import PageContainer from '../../components/layout/PageContainer';
import PageTitle from '../../components/layout/PageTitle';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import ResponsiveTable from '../../components/ui/ResponsiveTable';
import LoadingState from '../../components/ui/LoadingState';
import ErrorState from '../../components/ui/ErrorState';
import EmptyState from '../../components/ui/EmptyState';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import LeaveTypeForm from '../../components/features/LeaveTypeForm';

export default function LeaveTypesPage() {
  const { showToast } = useToast();
  const [editingItem, setEditingItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const {
    data: leaveTypes,
    loading,
    error,
    refetch,
  } = useFetch(
    (signal) => listLeaveTypesApi({ all: 'true' }, signal).then((r) => r.data || []),
    []
  );

  const handleSave = async (payload) => {
    if (editingItem) {
      await updateLeaveTypeApi(editingItem._id, payload);
      showToast(`Updated leave type "${payload.typeName}".`, 'success');
      setEditingItem(null);
    } else {
      await createLeaveTypeApi(payload);
      showToast(`Created leave type "${payload.typeName}".`, 'success');
    }
    refetch();
  };

  const handleToggleActive = async (item) => {
    try {
      await updateLeaveTypeApi(item._id, {
        typeName: item.typeName,
        maxDaysPerYear: item.maxDaysPerYear,
        description: item.description,
        requiresDocument: item.requiresDocument,
        isActive: !item.isActive,
      });
      showToast(
        `"${item.typeName}" is now ${!item.isActive ? 'Active' : 'Inactive'}.`,
        'success'
      );
      refetch();
    } catch (err) {
      showToast(err.message || 'Failed to update leave type.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteLeaveTypeApi(deleteTarget._id);
      showToast(`Deleted leave type "${deleteTarget.typeName}".`, 'success');
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      showToast(err.message || 'Could not delete leave type.', 'error');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <PageContainer>
      <PageTitle
        title="Leave Categories Management"
        subtitle="Configure official university leave types, annual working day allowances, and supporting document requirements."
      />

      <Card
        title={
          editingItem
            ? `Edit Leave Type: ${editingItem.typeName}`
            : 'Add New Leave Category'
        }
      >
        <LeaveTypeForm
          initialValues={editingItem}
          onSubmit={handleSave}
          onCancel={editingItem ? () => setEditingItem(null) : undefined}
        />
      </Card>

      <Card title="Configured Leave Categories">
        {loading && <LoadingState message="Loading leave categories…" />}
        {!loading && error && <ErrorState message={error} onRetry={refetch} />}

        {!loading && !error && leaveTypes && (
          <>
            {leaveTypes.length > 0 ? (
              <ResponsiveTable
                headers={[
                  'Leave Type',
                  'Max Days / Year',
                  'Document Rule',
                  'Description',
                  'Status',
                  'Actions',
                ]}
              >
                {leaveTypes.map((lt) => (
                  <tr key={lt._id}>
                    <td data-label="Leave Type">
                      <strong>{lt.typeName}</strong>
                    </td>
                    <td data-label="Max Days / Year">
                      {lt.maxDaysPerYear} working days
                    </td>
                    <td data-label="Document Rule">
                      {lt.requiresDocument ? (
                        <span className="status-badge status-badge--pending">
                          📎 Required
                        </span>
                      ) : (
                        <span className="text-muted">Optional</span>
                      )}
                    </td>
                    <td data-label="Description">{lt.description || '—'}</td>
                    <td data-label="Status">
                      {lt.isActive ? (
                        <span className="status-badge status-badge--approved">
                          ✔ Active
                        </span>
                      ) : (
                        <span className="status-badge status-badge--rejected">
                          ✖ Inactive
                        </span>
                      )}
                    </td>
                    <td data-label="Actions">
                      <div className="table-actions">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setEditingItem(lt)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleToggleActive(lt)}
                        >
                          {lt.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setDeleteTarget(lt)}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </ResponsiveTable>
            ) : (
              <EmptyState
                title="No leave categories configured"
                message="Use the form above to add your first leave category."
              />
            )}
          </>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Leave Category"
        message={`Are you sure you want to delete "${deleteTarget?.typeName}"? Note: if existing leave applications reference this category, deletion will be blocked and you should deactivate it instead.`}
        confirmLabel="Delete Category"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </PageContainer>
  );
}

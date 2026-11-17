import React, { useState } from 'react';
import Card from '../ui/Card';
import FormField from '../ui/FormField';
import Textarea from '../ui/Textarea';
import Button from '../ui/Button';
import ConfirmDialog from '../ui/ConfirmDialog';

export default function ReviewPanel({ application, onReviewSubmit }) {
  const [remarks, setRemarks] = useState(application?.adminRemarks || '');
  const [error, setError] = useState('');
  const [pendingAction, setPendingAction] = useState(null); // 'Approved' | 'Rejected' | null
  const [submitting, setSubmitting] = useState(false);

  if (!application || application.status !== 'Pending') {
    return null;
  }

  const handleOpenConfirm = (targetStatus) => {
    setError('');
    if (targetStatus === 'Rejected' && remarks.trim().length === 0) {
      setError(
        'Admin remarks are required when rejecting a leave application. Please explain the reason for rejection.'
      );
      return;
    }
    setPendingAction(targetStatus);
  };

  const handleConfirmReview = async () => {
    if (!pendingAction) return;
    setSubmitting(true);
    setError('');
    try {
      await onReviewSubmit({
        status: pendingAction,
        adminRemarks: remarks.trim(),
      });
      setPendingAction(null);
    } catch (err) {
      setError(err.message || 'Failed to submit review decision.');
      setPendingAction(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card title="Administrator Review Decision">
      <p className="text-muted">
        Review the applicant’s leave details, balance, and attached supporting
        document before approving or rejecting this request.
      </p>

      <FormField
        id="adminRemarks"
        label="Administrator / Dean's Office Remarks"
        error={error}
        hint={`Optional when approving; mandatory when rejecting (${remarks.trim().length} / 500 characters).`}
      >
        <Textarea
          id="adminRemarks"
          maxLength={500}
          placeholder="Enter official remarks, conditions, or reason for rejection…"
          value={remarks}
          error={error}
          onChange={(e) => {
            setRemarks(e.target.value);
            if (error) setError('');
          }}
        />
      </FormField>

      <div className="form-actions">
        <Button
          variant="danger"
          onClick={() => handleOpenConfirm('Rejected')}
          disabled={submitting}
        >
          ✖ Reject Application
        </Button>
        <Button
          variant="primary"
          onClick={() => handleOpenConfirm('Approved')}
          disabled={submitting}
        >
          ✔ Approve Application
        </Button>
      </div>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={
          pendingAction === 'Approved'
            ? 'Approve Leave Application'
            : 'Reject Leave Application'
        }
        message={
          pendingAction === 'Approved'
            ? `Are you sure you want to APPROVE this ${
                application.leaveType?.typeName || 'leave'
              } application (${application.numberOfDays} working day(s)) for ${
                application.applicant?.name || 'this employee'
              }?`
            : `Are you sure you want to REJECT this ${
                application.leaveType?.typeName || 'leave'
              } application for ${
                application.applicant?.name || 'this employee'
              }?`
        }
        confirmLabel={
          pendingAction === 'Approved' ? 'Yes, Approve' : 'Yes, Reject'
        }
        variant={pendingAction === 'Approved' ? 'primary' : 'danger'}
        loading={submitting}
        onConfirm={handleConfirmReview}
        onCancel={() => setPendingAction(null)}
      />
    </Card>
  );
}

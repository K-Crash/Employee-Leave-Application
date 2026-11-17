import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  getApplicationByIdApi,
  reviewApplicationApi,
  deleteApplicationApi,
  getDocumentUrl,
} from '../../api/applications';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import PageContainer from '../../components/layout/PageContainer';
import PageTitle from '../../components/layout/PageTitle';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingState from '../../components/ui/LoadingState';
import ErrorState from '../../components/ui/ErrorState';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import ReviewPanel from '../../components/features/ReviewPanel';
import {
  formatDate,
  formatDateTime,
} from '../../components/features/dateFormatters';

export default function AdminApplicationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const {
    data: app,
    setData: setApp,
    loading,
    error,
    refetch,
  } = useFetch(
    (signal) => getApplicationByIdApi(id, signal).then((res) => res.data),
    [id]
  );

  const handleReviewSubmit = async (reviewPayload) => {
    const res = await reviewApplicationApi(id, reviewPayload);
    setApp(res.data);
    showToast(
      `Leave application ${reviewPayload.status.toLowerCase()} successfully.`,
      'success'
    );
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteApplicationApi(id);
      showToast('Leave application deleted.', 'success');
      navigate('/admin/applications');
    } catch (err) {
      showToast(err.message || 'Failed to delete record.', 'error');
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <PageContainer>
      <PageTitle
        title="Administrator Application Review"
        subtitle={`Application ID: ${id}`}
        actions={
          <>
            <Link to="/admin/review" className="btn btn--secondary">
              ← Review Queue
            </Link>
            <Link to="/admin/applications" className="btn btn--secondary">
              All Applications
            </Link>
            {app && (
              <Button
                variant="danger"
                onClick={() => setConfirmDelete(true)}
              >
                Delete Record
              </Button>
            )}
          </>
        }
      />

      {loading && <LoadingState message="Loading leave application details…" />}
      {!loading && error && <ErrorState message={error} onRetry={refetch} />}

      {!loading && !error && app && (
        <>
          <Card
            title={`${app.leaveType ? app.leaveType.typeName : 'Leave'} — ${
              app.applicant ? app.applicant.name : 'Applicant'
            }`}
            actions={<StatusBadge status={app.status} />}
          >
            <div className="detail-grid">
              <div>
                <div className="detail-item__label">Applicant Name</div>
                <div className="detail-item__value">
                  {app.applicant ? (
                    <Link to={`/admin/employees/${app.applicant._id}`}>
                      {app.applicant.name}
                    </Link>
                  ) : (
                    '—'
                  )}
                </div>
              </div>
              <div>
                <div className="detail-item__label">Email Address</div>
                <div className="detail-item__value">
                  {app.applicant ? app.applicant.email : '—'}
                </div>
              </div>
              <div>
                <div className="detail-item__label">Department</div>
                <div className="detail-item__value">
                  {app.applicant ? app.applicant.department : '—'}
                </div>
              </div>
              <div>
                <div className="detail-item__label">Position</div>
                <div className="detail-item__value">
                  {app.applicant ? app.applicant.position : '—'}
                </div>
              </div>
              <div>
                <div className="detail-item__label">Leave Category</div>
                <div className="detail-item__value">
                  {app.leaveType ? app.leaveType.typeName : '—'}
                </div>
              </div>
              <div>
                <div className="detail-item__label">Inclusive Dates</div>
                <div className="detail-item__value">
                  {formatDate(app.startDate)} – {formatDate(app.endDate)}
                </div>
              </div>
              <div>
                <div className="detail-item__label">Working Days Requested</div>
                <div className="detail-item__value">
                  {app.numberOfDays} working day
                  {app.numberOfDays === 1 ? '' : 's'}
                </div>
              </div>
              <div>
                <div className="detail-item__label">Filed Timestamp</div>
                <div className="detail-item__value">
                  {formatDateTime(app.createdAt)}
                </div>
              </div>
            </div>

            <hr
              style={{
                border: 'none',
                borderTop: '1px solid var(--border)',
                margin: '1.25rem 0',
              }}
            />

            <div>
              <div className="detail-item__label">Applicant&apos;s Reason</div>
              <p style={{ marginTop: '0.35rem', whiteSpace: 'pre-wrap' }}>
                {app.reason}
              </p>
            </div>

            <div style={{ marginTop: '1rem' }}>
              <div className="detail-item__label">Supporting Document</div>
              {app.documentURL ? (
                <div
                  style={{
                    marginTop: '0.4rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <span>
                    📎{' '}
                    <strong>
                      {app.originalDocumentName || app.documentURL}
                    </strong>
                  </span>
                  <a
                    href={getDocumentUrl(app._id, false)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--secondary btn--sm"
                  >
                    Open / Preview Document
                  </a>
                  <a
                    href={getDocumentUrl(app._id, true)}
                    className="btn btn--secondary btn--sm"
                  >
                    Download File
                  </a>
                </div>
              ) : (
                <p className="text-muted" style={{ marginTop: '0.25rem' }}>
                  No supporting document attached.
                </p>
              )}
            </div>
          </Card>

          {app.status === 'Pending' ? (
            <ReviewPanel
              application={app}
              onReviewSubmit={handleReviewSubmit}
            />
          ) : (
            <Card title="Recorded Review Decision">
              <div className="detail-grid">
                <div>
                  <div className="detail-item__label">Final Status</div>
                  <div className="detail-item__value">
                    <StatusBadge status={app.status} />
                  </div>
                </div>
                <div>
                  <div className="detail-item__label">Reviewed By</div>
                  <div className="detail-item__value">
                    {app.reviewedBy ? app.reviewedBy.name : 'Administrator'}
                  </div>
                </div>
                <div>
                  <div className="detail-item__label">Reviewed At</div>
                  <div className="detail-item__value">
                    {formatDateTime(app.reviewedAt)}
                  </div>
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <div className="detail-item__label">Administrator Remarks</div>
                  <p style={{ marginTop: '0.25rem', marginBottom: 0 }}>
                    {app.adminRemarks || 'No remarks entered.'}
                  </p>
                </div>
              </div>
            </Card>
          )}
        </>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete Leave Application Record"
        message="Are you sure you want to permanently delete this leave application and any attached supporting document?"
        confirmLabel="Yes, Delete Permanently"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </PageContainer>
  );
}

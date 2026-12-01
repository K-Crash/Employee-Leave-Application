import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  getApplicationByIdApi,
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
import {
  formatDate,
  formatDateTime,
} from '../../components/features/dateFormatters';

export default function ApplicationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const {
    data: app,
    loading,
    error,
    refetch,
  } = useFetch(
    (signal) => getApplicationByIdApi(id, signal).then((res) => res.data),
    [id]
  );

  const handleCancelApplication = async () => {
    setCancelling(true);
    try {
      await deleteApplicationApi(id);
      showToast('Leave application cancelled and removed.', 'success');
      navigate('/applications');
    } catch (err) {
      showToast(err.message || 'Could not cancel application.', 'error');
      setConfirmCancel(false);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <PageContainer>
      <PageTitle
        title="Leave Application Details"
        subtitle={`Reference ID: ${id}`}
        actions={
          <>
            <Link to="/applications" className="btn btn--secondary">
              ← Back to My Applications
            </Link>
            {app && app.status === 'Pending' && (
              <>
                <Link
                  to={`/applications/${app._id}/edit`}
                  className="btn btn--primary"
                >
                  Edit Application
                </Link>
                <Button
                  variant="danger"
                  onClick={() => setConfirmCancel(true)}
                >
                  Cancel Request
                </Button>
              </>
            )}
          </>
        }
      />

      {loading && <LoadingState message="Loading leave application details…" />}
      {!loading && error && <ErrorState message={error} onRetry={refetch} />}

      {!loading && !error && app && (
        <>
          <Card
            title={app.leaveType ? app.leaveType.typeName : 'Leave Request'}
            actions={<StatusBadge status={app.status} />}
          >
            <div className="detail-grid">
              <div>
                <div className="detail-item__label">Applicant</div>
                <div className="detail-item__value">
                  {app.applicant ? app.applicant.name : '—'}
                </div>
              </div>
              <div>
                <div className="detail-item__label">Department &amp; Position</div>
                <div className="detail-item__value">
                  {app.applicant
                    ? `${app.applicant.department} (${app.applicant.position})`
                    : '—'}
                </div>
              </div>
              <div>
                <div className="detail-item__label">Leave Period</div>
                <div className="detail-item__value">
                  {formatDate(app.startDate)} – {formatDate(app.endDate)}
                </div>
              </div>
              <div>
                <div className="detail-item__label">
                  Duration ({app.durationUnit === 'calendar' ? 'Calendar Days' : 'Working Days'})
                </div>
                <div className="detail-item__value">
                  {app.numberOfDays}{' '}
                  {app.durationUnit === 'calendar' ? 'calendar' : 'working'} day
                  {app.numberOfDays === 1 ? '' : 's'}
                </div>
              </div>
              <div>
                <div className="detail-item__label">Compensation Type</div>
                <div className="detail-item__value">
                  {app.compensationType === 'Without Pay' ? (
                    <span className="status-badge status-badge--pending">
                      Without Pay
                    </span>
                  ) : (
                    <span className="status-badge status-badge--approved">
                      ✔ Full Pay
                    </span>
                  )}
                </div>
              </div>
              {app.parentalCategory && (
                <div>
                  <div className="detail-item__label">Parental Leave Category</div>
                  <div className="detail-item__value">{app.parentalCategory}</div>
                </div>
              )}
              {app.expectedDeliveryDate && (
                <div>
                  <div className="detail-item__label">Expected Delivery Date</div>
                  <div className="detail-item__value">
                    {formatDate(app.expectedDeliveryDate)}
                  </div>
                </div>
              )}
              {app.actualDeliveryDate && (
                <div>
                  <div className="detail-item__label">Actual Delivery Date</div>
                  <div className="detail-item__value">
                    {formatDate(app.actualDeliveryDate)}
                  </div>
                </div>
              )}
              <div>
                <div className="detail-item__label">Date Filed</div>
                <div className="detail-item__value">
                  {formatDateTime(app.createdAt)}
                </div>
              </div>
              <div>
                <div className="detail-item__label">Current Status</div>
                <div className="detail-item__value">
                  <StatusBadge status={app.status} />
                </div>
              </div>
            </div>

            {app.eligibilityClassification && (
              <div
                className={`state-box ${
                  app.statutoryEligible === false ? 'state-box--error' : ''
                }`}
                style={{
                  padding: '0.85rem 1rem',
                  marginTop: '1rem',
                  marginBottom: '0.5rem',
                  textAlign: 'left',
                  fontSize: '0.88rem',
                }}
              >
                <div>
                  <strong>Statutory Classification: </strong>
                  {app.eligibilityClassification}
                </div>
                {Array.isArray(app.eligibilityIssues) &&
                  app.eligibilityIssues.length > 0 && (
                    <ul style={{ margin: '0.4rem 0 0 0', paddingLeft: '1.2rem' }}>
                      {app.eligibilityIssues.map((issue) => (
                        <li key={issue}>{issue}</li>
                      ))}
                    </ul>
                  )}
              </div>
            )}

            {app.maternityDetails &&
              (app.maternityDetails.isSoloParent ||
                app.maternityDetails.allocationEnabled ||
                app.maternityDetails.extensionNoticeProvided) && (
                <div className="detail-grid" style={{ marginTop: '1rem' }}>
                  {app.parentalCategory === 'Solo Parent Additional Leave' && (
                    <>
                      <div>
                        <div className="detail-item__label">Solo Parent Status</div>
                        <div className="detail-item__value">
                          {app.maternityDetails.isSoloParent ? 'Yes' : 'No'}
                        </div>
                      </div>
                      <div>
                        <div className="detail-item__label">Solo Parent ID</div>
                        <div className="detail-item__value">
                          {app.maternityDetails.hasSoloParentId
                            ? `Available (${app.maternityDetails.soloParentIdNumber || 'N/A'})`
                            : 'Not Available'}
                        </div>
                      </div>
                    </>
                  )}
                  {app.maternityDetails.allocationEnabled && (
                    <div style={{ gridColumn: '1 / -1' }}>
                      <div className="detail-item__label">
                        Maternity Leave Allocation (Deducted from Entitlement)
                      </div>
                      <div className="detail-item__value">
                        {app.maternityDetails.allocationDays} day(s) allocated to{' '}
                        {app.maternityDetails.allocationRecipientType}:{' '}
                        {app.maternityDetails.allocationRecipientName}
                        {app.maternityDetails.allocationRecipientRelationship
                          ? ` (${app.maternityDetails.allocationRecipientRelationship})`
                          : ''}{' '}
                        · Written Consent:{' '}
                        {app.maternityDetails.allocationMotherConsent ? 'Yes' : 'No'}
                      </div>
                    </div>
                  )}
                </div>
              )}

            {app.paternityDetails && app.paternityDetails.civilStatus && (
              <div className="detail-grid" style={{ marginTop: '1rem' }}>
                <div>
                  <div className="detail-item__label">Civil Status</div>
                  <div className="detail-item__value">
                    {app.paternityDetails.civilStatus}
                  </div>
                </div>
                <div>
                  <div className="detail-item__label">Legally Married</div>
                  <div className="detail-item__value">
                    {app.paternityDetails.isLegallyMarried ? 'Yes' : 'No'}
                  </div>
                </div>
                <div>
                  <div className="detail-item__label">Spouse&apos;s Full Name</div>
                  <div className="detail-item__value">
                    {app.paternityDetails.spouseName || '—'}
                  </div>
                </div>
                <div>
                  <div className="detail-item__label">Cohabiting with Spouse</div>
                  <div className="detail-item__value">
                    {app.paternityDetails.isCohabitingWithSpouse ? 'Yes' : 'No'}
                  </div>
                </div>
                <div>
                  <div className="detail-item__label">Type of Delivery</div>
                  <div className="detail-item__value">
                    {app.paternityDetails.deliveryType || '—'}
                  </div>
                </div>
                <div>
                  <div className="detail-item__label">
                    Previous Deliveries Covered
                  </div>
                  <div className="detail-item__value">
                    {app.paternityDetails.previousDeliveriesCovered}
                  </div>
                </div>
              </div>
            )}

            <hr
              style={{
                border: 'none',
                borderTop: '1px solid var(--border)',
                margin: '1.25rem 0',
              }}
            />

            <div>
              <div className="detail-item__label">Reason for Leave</div>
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
                    Preview Document
                  </a>
                  <a
                    href={getDocumentUrl(app._id, true)}
                    className="btn btn--secondary btn--sm"
                  >
                    Download
                  </a>
                </div>
              ) : (
                <p className="text-muted" style={{ marginTop: '0.25rem' }}>
                  No supporting document attached.
                </p>
              )}
            </div>
          </Card>

          <Card title="Administrator Review & Remarks">
            {app.status === 'Pending' ? (
              <p className="text-muted" style={{ margin: 0 }}>
                ⏳ This application is currently in the CEIT Dean&apos;s Office
                review queue. You may still edit or cancel it while it remains
                Pending.
              </p>
            ) : (
              <div className="detail-grid">
                <div>
                  <div className="detail-item__label">Decision</div>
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
                  <div className="detail-item__label">Admin Remarks</div>
                  <p style={{ marginTop: '0.25rem', marginBottom: 0 }}>
                    {app.adminRemarks || 'No additional remarks provided.'}
                  </p>
                </div>
              </div>
            )}
          </Card>
        </>
      )}

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel Leave Application"
        message="Are you sure you want to cancel and delete this Pending leave application? This action cannot be undone."
        confirmLabel="Yes, Cancel Request"
        variant="danger"
        loading={cancelling}
        onConfirm={handleCancelApplication}
        onCancel={() => setConfirmCancel(false)}
      />
    </PageContainer>
  );
}

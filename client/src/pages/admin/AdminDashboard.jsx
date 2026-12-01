import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { getAdminDashboardApi } from '../../api/reports';
import { verifyUserAccountApi } from '../../api/users';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import PageContainer from '../../components/layout/PageContainer';
import PageTitle from '../../components/layout/PageTitle';
import StatCard from '../../components/ui/StatCard';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import FormField from '../../components/ui/FormField';
import Textarea from '../../components/ui/Textarea';
import ResponsiveTable from '../../components/ui/ResponsiveTable';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import LoadingState from '../../components/ui/LoadingState';
import ErrorState from '../../components/ui/ErrorState';
import EmptyState from '../../components/ui/EmptyState';
import LeaveApplicationTable from '../../components/features/LeaveApplicationTable';
import {
  formatDate,
  formatDateTime,
} from '../../components/features/dateFormatters';

export default function AdminDashboard() {
  const { showToast } = useToast();
  const { data, loading, error, refetch } = useFetch(
    (signal) => getAdminDashboardApi(signal).then((res) => res.data),
    []
  );

  const [inspectTarget, setInspectTarget] = useState(null);
  const [approveTarget, setApproveTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [verifySubmitting, setVerifySubmitting] = useState(false);

  const maxCount =
    data && data.applicationsByLeaveType && data.applicationsByLeaveType.length > 0
      ? Math.max(...data.applicationsByLeaveType.map((i) => i.count), 1)
      : 1;

  const handleConfirmApprove = async () => {
    if (!approveTarget) return;
    setVerifySubmitting(true);
    try {
      await verifyUserAccountApi(approveTarget._id, {
        accountStatus: 'Approved',
      });
      showToast(
        `Approved account registration for ${approveTarget.name}. They may now log in.`,
        'success'
      );
      setApproveTarget(null);
      setInspectTarget(null);
      refetch();
    } catch (err) {
      showToast(err.message || 'Failed to approve account.', 'error');
    } finally {
      setVerifySubmitting(false);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    setVerifySubmitting(true);
    try {
      await verifyUserAccountApi(rejectTarget._id, {
        accountStatus: 'Rejected',
        rejectionReason: rejectionReason.trim(),
      });
      showToast(
        `Rejected account registration for ${rejectTarget.name}.`,
        'success'
      );
      setRejectTarget(null);
      setRejectionReason('');
      setInspectTarget(null);
      refetch();
    } catch (err) {
      showToast(err.message || 'Failed to reject account.', 'error');
    } finally {
      setVerifySubmitting(false);
    }
  };

  return (
    <PageContainer>
      <PageTitle
        title="CEIT Dean's Office — Administrator Dashboard"
        subtitle="Real-time overview of faculty and staff leave applications, account verifications, review queue, and leave category analytics."
        actions={
          <>
            <Link to="/admin/review" className="btn btn--primary">
              Review Pending Queue ({data ? data.pending : 0})
            </Link>
            <Link to="/admin/reports" className="btn btn--secondary">
              Generate Reports
            </Link>
          </>
        }
      />

      {loading && (
        <LoadingState message="Loading CEIT Dean's Office dashboard metrics…" />
      )}
      {!loading && error && <ErrorState message={error} onRetry={refetch} />}

      {!loading && !error && data && (
        <>
          <div className="stats-grid">
            <StatCard
              label="Active Employees"
              value={data.totalEmployees}
              sub="Registered faculty & staff"
              icon="👥"
            />
            <StatCard
              label="Total Applications"
              value={data.totalApplications}
              sub="All filed records"
              icon="📋"
            />
            <StatCard
              label="Pending Review"
              value={data.pending}
              sub="Awaiting decision"
              icon="⏳"
              variant="pending"
            />
            <StatCard
              label="Approved"
              value={data.approved}
              sub="Authorized leaves"
              icon="✔"
              variant="approved"
            />
            <StatCard
              label="Rejected"
              value={data.rejected}
              sub="Declined with remarks"
              icon="✖"
              variant="rejected"
            />
            <StatCard
              label="On Leave Today"
              value={data.onLeaveToday}
              sub="Approved for today"
              icon="📅"
            />
          </div>

          <Card
            title={`Account Verification Queue — Newly Registered Accounts (${
              data.pendingVerifications ? data.pendingVerifications.length : 0
            })`}
            actions={
              <Link to="/admin/employees" className="btn btn--secondary btn--sm">
                Manage All Employees →
              </Link>
            }
          >
            {data.pendingVerifications && data.pendingVerifications.length > 0 ? (
              <ResponsiveTable
                headers={[
                  'Employee Full Name',
                  'Email Address',
                  'CEIT Department / Unit',
                  'Position',
                  'Registration Date',
                  'Account Status',
                  'Available Actions',
                ]}
              >
                {data.pendingVerifications.map((acct) => (
                  <tr key={acct._id}>
                    <td data-label="Employee Full Name">
                      <strong>{acct.name}</strong>
                    </td>
                    <td data-label="Email Address">{acct.email}</td>
                    <td data-label="CEIT Department / Unit">
                      {acct.department || '—'}
                    </td>
                    <td data-label="Position">{acct.position || '—'}</td>
                    <td data-label="Registration Date">
                      {formatDate(acct.created_at)}
                    </td>
                    <td data-label="Account Status">
                      <span className="status-badge status-badge--pending">
                        ⏳ {acct.accountStatus || 'Pending Verification'}
                      </span>
                    </td>
                    <td data-label="Available Actions">
                      <div className="table-actions">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setInspectTarget(acct)}
                        >
                          View Details
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => setApproveTarget(acct)}
                        >
                          ✔ Approve Account
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            setRejectionReason('');
                            setRejectTarget(acct);
                          }}
                        >
                          ✖ Reject Account
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </ResponsiveTable>
            ) : (
              <EmptyState
                title="No pending account registrations"
                message="All newly registered employee accounts have been verified."
              />
            )}
          </Card>

          <div className="two-col-grid">
            <Card
              title="Applications by Leave Category"
              actions={
                <Link
                  to="/admin/leave-types"
                  className="btn btn--secondary btn--sm"
                >
                  Manage Categories
                </Link>
              }
            >
              {data.applicationsByLeaveType &&
              data.applicationsByLeaveType.length > 0 ? (
                <div className="bar-chart">
                  {data.applicationsByLeaveType.map((item) => {
                    const widthPct = Math.max(
                      8,
                      Math.round((item.count / maxCount) * 100)
                    );
                    return (
                      <div
                        key={item.leaveTypeId || item.typeName}
                        className="bar-chart__row"
                      >
                        <div className="bar-chart__label-row">
                          <span>{item.typeName}</span>
                          <span>
                            {item.count} request{item.count === 1 ? '' : 's'} (
                            {item.totalDays}d)
                          </span>
                        </div>
                        <div className="bar-chart__track">
                          <div
                            className="bar-chart__fill"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-muted">No leave applications recorded yet.</p>
              )}
            </Card>

            <Card title="Quick Administrative Actions">
              <div className="quick-actions-grid">
                <Link to="/admin/review" className="btn btn--primary">
                  ⏳ Review Queue
                </Link>
                <Link to="/admin/employees/new" className="btn btn--secondary">
                  + Add Employee
                </Link>
                <Link to="/admin/leave-types" className="btn btn--secondary">
                  ⚙ Leave Categories
                </Link>
                <Link to="/admin/reports" className="btn btn--secondary">
                  🖨 Print Leave Report
                </Link>
                <Link to="/admin/applications" className="btn btn--secondary">
                  📂 All Applications
                </Link>
                <Link to="/admin/logs" className="btn btn--secondary">
                  🛡 Security Audit Logs
                </Link>
              </div>
            </Card>
          </div>

          <Card
            title="Pending Review Queue (Oldest First)"
            actions={
              <Link to="/admin/review" className="btn btn--secondary btn--sm">
                Open Full Queue →
              </Link>
            }
          >
            {data.recentPending && data.recentPending.length > 0 ? (
              <LeaveApplicationTable
                items={data.recentPending}
                basePath="/admin/applications"
                showApplicant
              />
            ) : (
              <EmptyState
                title="Review queue is clear"
                message="All submitted employee leave applications have been reviewed."
              />
            )}
          </Card>
        </>
      )}

      {/* View Registration Details Modal */}
      {inspectTarget && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspect-registration-title"
        >
          <div className="modal-card" style={{ maxWidth: '540px' }}>
            <h3 id="inspect-registration-title" className="modal-card__title">
              Submitted Account Registration Details
            </h3>
            <p className="text-muted" style={{ fontSize: '0.88rem' }}>
              Inspect the employee&apos;s submitted registration information before
              approving or rejecting the account.
            </p>
            <div className="detail-grid" style={{ marginTop: '1rem' }}>
              <div>
                <div className="detail-item__label">Employee Full Name</div>
                <div className="detail-item__value">{inspectTarget.name}</div>
              </div>
              <div>
                <div className="detail-item__label">Email Address</div>
                <div className="detail-item__value">{inspectTarget.email}</div>
              </div>
              <div>
                <div className="detail-item__label">Sex</div>
                <div className="detail-item__value">
                  {inspectTarget.sex || 'Not Set'}
                </div>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <div className="detail-item__label">CEIT Department / Unit</div>
                <div className="detail-item__value">
                  {inspectTarget.department || '—'}
                </div>
              </div>
              <div>
                <div className="detail-item__label">Position</div>
                <div className="detail-item__value">
                  {inspectTarget.position || '—'}
                </div>
              </div>
              <div>
                <div className="detail-item__label">Assigned System Role</div>
                <div className="detail-item__value">
                  <span className="role-badge">{inspectTarget.role}</span>
                </div>
              </div>
              <div>
                <div className="detail-item__label">Registration Date</div>
                <div className="detail-item__value">
                  {formatDateTime(inspectTarget.created_at)}
                </div>
              </div>
              <div>
                <div className="detail-item__label">Account Status</div>
                <div className="detail-item__value">
                  <span className="status-badge status-badge--pending">
                    ⏳ {inspectTarget.accountStatus || 'Pending Verification'}
                  </span>
                </div>
              </div>
            </div>

            <div className="modal-card__actions" style={{ flexWrap: 'wrap' }}>
              <Button
                variant="secondary"
                onClick={() => setInspectTarget(null)}
              >
                Close
              </Button>
              <Link
                to={`/admin/employees/${inspectTarget._id}`}
                className="btn btn--secondary"
              >
                Full Profile
              </Link>
              <Button
                variant="danger"
                onClick={() => {
                  const target = inspectTarget;
                  setInspectTarget(null);
                  setRejectionReason('');
                  setRejectTarget(target);
                }}
              >
                ✖ Reject Account
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  const target = inspectTarget;
                  setInspectTarget(null);
                  setApproveTarget(target);
                }}
              >
                ✔ Approve Account
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Approve Account Confirmation Modal */}
      <ConfirmDialog
        open={Boolean(approveTarget)}
        title="Approve Employee Account Registration"
        message={`Are you sure you want to verify and APPROVE the account for ${approveTarget?.name} (${approveTarget?.email} · ${approveTarget?.department})? Once approved, this employee will be able to log in to the system.`}
        confirmLabel="Yes, Approve Account"
        variant="primary"
        loading={verifySubmitting}
        onConfirm={handleConfirmApprove}
        onCancel={() => setApproveTarget(null)}
      />

      {/* Reject Account Confirmation Modal */}
      <ConfirmDialog
        open={Boolean(rejectTarget)}
        title="Reject Employee Account Registration"
        message={`Are you sure you want to REJECT the account registration for ${rejectTarget?.name} (${rejectTarget?.email})? Rejected accounts will not be allowed to log in.`}
        confirmLabel="Yes, Reject Account"
        variant="danger"
        loading={verifySubmitting}
        onConfirm={handleConfirmReject}
        onCancel={() => {
          setRejectTarget(null);
          setRejectionReason('');
        }}
      >
        <FormField
          id="reject-account-reason"
          label="Rejection Reason (Optional)"
          hint="Provide a reason if you wish to inform the user why their registration was declined."
        >
          <Textarea
            id="reject-account-reason"
            maxLength={500}
            placeholder="e.g., Unrecognized university email or mismatched department assignment…"
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
          />
        </FormField>
      </ConfirmDialog>
    </PageContainer>
  );
}

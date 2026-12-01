import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  getUserByIdApi,
  getUserApplicationsApi,
  verifyUserAccountApi,
} from '../../api/users';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import PageContainer from '../../components/layout/PageContainer';
import PageTitle from '../../components/layout/PageTitle';
import Card from '../../components/ui/Card';
import StatCard from '../../components/ui/StatCard';
import Button from '../../components/ui/Button';
import FormField from '../../components/ui/FormField';
import Textarea from '../../components/ui/Textarea';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import LoadingState from '../../components/ui/LoadingState';
import ErrorState from '../../components/ui/ErrorState';
import EmptyState from '../../components/ui/EmptyState';
import LeaveBalanceCards from '../../components/features/LeaveBalanceCards';
import LeaveApplicationTable from '../../components/features/LeaveApplicationTable';
import { renderAccountStatusBadge } from '../../components/features/EmployeeTable';
import { formatDate, formatDateTime } from '../../components/features/dateFormatters';

export default function EmployeeDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [confirmApprove, setConfirmApprove] = useState(false);
  const [confirmReject, setConfirmReject] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [verifying, setVerifying] = useState(false);

  const { data, loading, error, refetch } = useFetch(
    async (signal) => {
      const [userRes, appsRes] = await Promise.all([
        getUserByIdApi(id, signal),
        getUserApplicationsApi(id, signal),
      ]);
      return {
        profile: userRes.data,
        applications: appsRes.data || [],
      };
    },
    [id]
  );

  const handleVerify = async (targetStatus) => {
    setVerifying(true);
    try {
      await verifyUserAccountApi(id, {
        accountStatus: targetStatus,
        rejectionReason:
          targetStatus === 'Rejected' ? rejectionReason.trim() : '',
      });
      showToast(
        targetStatus === 'Approved'
          ? 'Employee account verified and approved.'
          : 'Employee account registration rejected.',
        'success'
      );
      setConfirmApprove(false);
      setConfirmReject(false);
      setRejectionReason('');
      refetch();
    } catch (err) {
      showToast(err.message || 'Verification failed.', 'error');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <PageContainer>
      <PageTitle
        title={data?.profile ? data.profile.name : 'Employee Profile'}
        subtitle={`Employee Record ID: ${id}`}
        actions={
          <>
            <Link to="/admin/employees" className="btn btn--secondary">
              ← Back to Employees
            </Link>
            {data?.profile &&
              data.profile.accountStatus === 'Pending Verification' && (
                <>
                  <Button
                    variant="primary"
                    onClick={() => setConfirmApprove(true)}
                  >
                    ✔ Approve Account
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => {
                      setRejectionReason('');
                      setConfirmReject(true);
                    }}
                  >
                    ✖ Reject Account
                  </Button>
                </>
              )}
            {data?.profile && (
              <Link
                to={`/admin/employees/${data.profile._id}/edit`}
                className="btn btn--primary"
              >
                Edit Employee Account
              </Link>
            )}
          </>
        }
      />

      {loading && (
        <LoadingState message="Loading employee profile and leave history…" />
      )}
      {!loading && error && <ErrorState message={error} onRetry={refetch} />}

      {!loading && !error && data && data.profile && (
        <>
          <Card title="Employee Account Information">
            <div className="detail-grid">
              <div>
                <div className="detail-item__label">Full Name</div>
                <div className="detail-item__value">{data.profile.name}</div>
              </div>
              <div>
                <div className="detail-item__label">Email Address</div>
                <div className="detail-item__value">{data.profile.email}</div>
              </div>
              <div>
                <div className="detail-item__label">Sex</div>
                <div className="detail-item__value">
                  {data.profile.sex || (
                    <span className="text-muted">
                      Not Set (Edit account to complete)
                    </span>
                  )}
                </div>
              </div>
              <div>
                <div className="detail-item__label">Department / Unit</div>
                <div className="detail-item__value">
                  {data.profile.department}
                </div>
              </div>
              <div>
                <div className="detail-item__label">Position</div>
                <div className="detail-item__value">
                  {data.profile.position}
                </div>
              </div>
              <div>
                <div className="detail-item__label">System Role</div>
                <div className="detail-item__value">
                  <span className="role-badge">{data.profile.role}</span>
                </div>
              </div>
              <div>
                <div className="detail-item__label">Account Status</div>
                <div className="detail-item__value">
                  {renderAccountStatusBadge(data.profile)}
                </div>
              </div>
              <div>
                <div className="detail-item__label">Registered On</div>
                <div className="detail-item__value">
                  {formatDate(data.profile.created_at)}
                </div>
              </div>
              <div>
                <div className="detail-item__label">Last Login</div>
                <div className="detail-item__value">
                  {formatDateTime(data.profile.lastLoginAt)}
                </div>
              </div>
              {data.profile.accountStatus === 'Rejected' &&
                data.profile.rejectionReason && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <div className="detail-item__label">Rejection Reason</div>
                    <div className="detail-item__value">
                      {data.profile.rejectionReason}
                    </div>
                  </div>
                )}
            </div>
          </Card>

          <div className="stats-grid">
            <StatCard
              label="Total Applications"
              value={data.profile.applicationCounts?.total || 0}
              icon="📋"
            />
            <StatCard
              label="Pending"
              value={data.profile.applicationCounts?.Pending || 0}
              icon="⏳"
              variant="pending"
            />
            <StatCard
              label="Approved"
              value={data.profile.applicationCounts?.Approved || 0}
              icon="✔"
              variant="approved"
            />
            <StatCard
              label="Rejected"
              value={data.profile.applicationCounts?.Rejected || 0}
              icon="✖"
              variant="rejected"
            />
          </div>

          <h2
            style={{
              fontSize: '1.15rem',
              color: 'var(--cvsu-green-900)',
              marginBottom: '0.75rem',
            }}
          >
            Annual Leave Balances ({new Date().getFullYear()})
          </h2>
          <LeaveBalanceCards balances={data.profile.leaveBalances || []} />

          <Card title="Employee Leave Application History">
            {data.applications.length > 0 ? (
              <LeaveApplicationTable
                items={data.applications}
                basePath="/admin/applications"
              />
            ) : (
              <EmptyState
                title="No leave history"
                message="This employee has not submitted any leave applications yet."
              />
            )}
          </Card>
        </>
      )}

      <ConfirmDialog
        open={confirmApprove}
        title="Approve Employee Account Registration"
        message={`Verify and approve the account for ${data?.profile?.name} (${data?.profile?.email})?`}
        confirmLabel="Yes, Approve Account"
        variant="primary"
        loading={verifying}
        onConfirm={() => handleVerify('Approved')}
        onCancel={() => setConfirmApprove(false)}
      />

      <ConfirmDialog
        open={confirmReject}
        title="Reject Employee Account Registration"
        message={`Reject the account registration for ${data?.profile?.name} (${data?.profile?.email})?`}
        confirmLabel="Yes, Reject Account"
        variant="danger"
        loading={verifying}
        onConfirm={() => handleVerify('Rejected')}
        onCancel={() => {
          setConfirmReject(false);
          setRejectionReason('');
        }}
      >
        <FormField
          id="detail-reject-reason"
          label="Rejection Reason (Optional)"
        >
          <Textarea
            id="detail-reject-reason"
            maxLength={500}
            placeholder="Optional reason for rejecting this registration…"
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
          />
        </FormField>
      </ConfirmDialog>
    </PageContainer>
  );
}

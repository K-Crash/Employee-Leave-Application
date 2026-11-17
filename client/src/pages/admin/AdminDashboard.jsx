import React from 'react';
import { Link } from 'react-router-dom';
import { getAdminDashboardApi } from '../../api/reports';
import { useFetch } from '../../hooks/useFetch';
import PageContainer from '../../components/layout/PageContainer';
import PageTitle from '../../components/layout/PageTitle';
import StatCard from '../../components/ui/StatCard';
import Card from '../../components/ui/Card';
import LoadingState from '../../components/ui/LoadingState';
import ErrorState from '../../components/ui/ErrorState';
import EmptyState from '../../components/ui/EmptyState';
import LeaveApplicationTable from '../../components/features/LeaveApplicationTable';

export default function AdminDashboard() {
  const { data, loading, error, refetch } = useFetch(
    (signal) => getAdminDashboardApi(signal).then((res) => res.data),
    []
  );

  const maxCount =
    data && data.applicationsByLeaveType && data.applicationsByLeaveType.length > 0
      ? Math.max(...data.applicationsByLeaveType.map((i) => i.count), 1)
      : 1;

  return (
    <PageContainer>
      <PageTitle
        title="CEIT Dean's Office — Administrator Dashboard"
        subtitle="Real-time overview of faculty and staff leave applications, review queue, and leave category analytics."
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
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.75rem',
                }}
              >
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
    </PageContainer>
  );
}

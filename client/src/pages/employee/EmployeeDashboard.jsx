import React from 'react';
import { Link } from 'react-router-dom';
import { getEmployeeDashboardApi } from '../../api/reports';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import PageContainer from '../../components/layout/PageContainer';
import PageTitle from '../../components/layout/PageTitle';
import StatCard from '../../components/ui/StatCard';
import Card from '../../components/ui/Card';
import LoadingState from '../../components/ui/LoadingState';
import ErrorState from '../../components/ui/ErrorState';
import EmptyState from '../../components/ui/EmptyState';
import LeaveBalanceCards from '../../components/features/LeaveBalanceCards';
import LeaveApplicationTable from '../../components/features/LeaveApplicationTable';
import { formatDate } from '../../components/features/dateFormatters';

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const { data, loading, error, refetch } = useFetch(
    (signal) => getEmployeeDashboardApi(signal).then((res) => res.data),
    []
  );

  return (
    <PageContainer>
      <PageTitle
        title={`Welcome, ${user?.name || 'Employee'}`}
        subtitle={`${user?.position || 'Faculty / Staff'} · ${
          user?.department || 'CEIT'
        }`}
        actions={
          <Link to="/apply" className="btn btn--primary">
            + Apply for Leave
          </Link>
        }
      />

      {loading && (
        <LoadingState message="Loading your leave balances and recent applications…" />
      )}

      {!loading && error && (
        <ErrorState message={error} onRetry={refetch} />
      )}

      {!loading && !error && data && (
        <>
          <div className="stats-grid">
            <StatCard
              label="Total Applications"
              value={data.counts.total}
              sub="All filed leave requests"
              icon="📁"
            />
            <StatCard
              label="Pending Review"
              value={data.counts.pending}
              sub="Awaiting Dean's Office"
              icon="⏳"
              variant="pending"
            />
            <StatCard
              label="Approved"
              value={data.counts.approved}
              sub="Confirmed leave requests"
              icon="✔"
              variant="approved"
            />
            <StatCard
              label="Rejected"
              value={data.counts.rejected}
              sub="Returned with remarks"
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
          <LeaveBalanceCards balances={data.balances} />

          {data.upcomingApproved && data.upcomingApproved.length > 0 && (
            <Card title="Upcoming Approved Leave">
              <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                {data.upcomingApproved.map((item) => (
                  <li key={item._id} style={{ marginBottom: '0.4rem' }}>
                    <strong>{item.leaveType?.typeName}</strong>:{' '}
                    {formatDate(item.startDate)} – {formatDate(item.endDate)} (
                    {item.numberOfDays}{' '}
                    {item.durationUnit === 'calendar' ? 'calendar' : 'working'}{' '}
                    day
                    {item.numberOfDays === 1 ? '' : 's'}){' '}
                    <Link to={`/applications/${item._id}`}>View Details</Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card
            title="Recent Leave Applications"
            actions={
              <Link to="/applications" className="btn btn--secondary btn--sm">
                View All History →
              </Link>
            }
          >
            {data.recentApplications && data.recentApplications.length > 0 ? (
              <LeaveApplicationTable
                items={data.recentApplications}
                basePath="/applications"
              />
            ) : (
              <EmptyState
                title="No leave applications filed yet"
                message="Submit your first online leave request using the Apply for Leave button above."
                action={
                  <Link to="/apply" className="btn btn--primary">
                    Apply for Leave
                  </Link>
                }
              />
            )}
          </Card>
        </>
      )}
    </PageContainer>
  );
}

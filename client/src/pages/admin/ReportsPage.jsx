import React, { useState } from 'react';
import {
  getLeaveReportApi,
  getLeaveReportCsvUrl,
} from '../../api/reports';
import { listLeaveTypesApi } from '../../api/leaveTypes';
import { listUsersApi } from '../../api/users';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import PageContainer from '../../components/layout/PageContainer';
import PageTitle from '../../components/layout/PageTitle';
import CvsuSeal from '../../components/layout/CvsuSeal';
import Card from '../../components/ui/Card';
import StatCard from '../../components/ui/StatCard';
import Button from '../../components/ui/Button';
import ResponsiveTable from '../../components/ui/ResponsiveTable';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingState from '../../components/ui/LoadingState';
import ErrorState from '../../components/ui/ErrorState';
import EmptyState from '../../components/ui/EmptyState';
import ReportFilters from '../../components/features/ReportFilters';
import {
  formatDate,
  formatDateTime,
} from '../../components/features/dateFormatters';

const INITIAL_FILTERS = {
  from: '',
  to: '',
  status: '',
  leaveType: '',
  department: '',
  employee: '',
};

export default function ReportsPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const { data: metaData } = useFetch(async (signal) => {
    const [ltRes, empRes] = await Promise.all([
      listLeaveTypesApi({ all: 'true' }, signal),
      listUsersApi({ role: 'employee', limit: 100 }, signal),
    ]);
    return {
      leaveTypes: ltRes.data || [],
      employees: empRes.data || [],
    };
  }, []);

  const {
    data: report,
    loading,
    error,
    refetch,
  } = useFetch(
    (signal) => getLeaveReportApi(filters, signal).then((res) => res.data),
    [
      filters.from,
      filters.to,
      filters.status,
      filters.leaveType,
      filters.department,
      filters.employee,
    ]
  );

  const handlePrint = () => {
    window.print();
  };

  return (
    <PageContainer>
      {/* Official Printed Letterhead (only visible when printing) */}
      <div className="print-only print-letterhead">
        <div>
          <CvsuSeal size={56} />
        </div>
        <div>
          <p className="print-letterhead__sub">Republic of the Philippines</p>
          <h1 className="print-letterhead__title">CAVITE STATE UNIVERSITY</h1>
          <p className="print-letterhead__sub">
            Don Severino de las Alas Campus · Indang, Cavite
          </p>
          <p className="print-letterhead__sub">
            <strong>
              College of Engineering and Information Technology (CEIT) — Official
              Employee Leave Report
            </strong>
          </p>
          <p className="print-letterhead__sub">
            Generated on {formatDateTime(report?.generatedAt || new Date())} by{' '}
            {user?.name || 'Administrator'}
          </p>
        </div>
      </div>

      <PageTitle
        title="Leave Reports & Printable Summary"
        subtitle="Filter leave transactions by date range, status, department, leave category, or employee; print with official CvSU-CEIT letterhead or export to CSV."
        actions={
          <>
            <a
              href={getLeaveReportCsvUrl(filters)}
              className="btn btn--secondary"
            >
              ⬇ Export CSV
            </a>
            <Button variant="primary" onClick={handlePrint}>
              🖨 Print Report
            </Button>
          </>
        }
      />

      <ReportFilters
        filters={filters}
        leaveTypes={metaData?.leaveTypes || []}
        employees={metaData?.employees || []}
        onChange={setFilters}
        onReset={() => setFilters(INITIAL_FILTERS)}
      />

      {loading && <LoadingState message="Generating leave report…" />}
      {!loading && error && <ErrorState message={error} onRetry={refetch} />}

      {!loading && !error && report && (
        <>
          <div className="stats-grid">
            <StatCard
              label="Matched Applications"
              value={report.summary.totalApplications}
              sub={`${report.summary.totalWorkingDays} total working days`}
              icon="📊"
            />
            <StatCard
              label="Approved"
              value={report.summary.byStatus.Approved}
              icon="✔"
              variant="approved"
            />
            <StatCard
              label="Pending"
              value={report.summary.byStatus.Pending}
              icon="⏳"
              variant="pending"
            />
            <StatCard
              label="Rejected"
              value={report.summary.byStatus.Rejected}
              icon="✖"
              variant="rejected"
            />
          </div>

          {report.summary.byLeaveType &&
            report.summary.byLeaveType.length > 0 && (
              <Card title="Summary by Leave Category">
                <ResponsiveTable
                  headers={[
                    'Leave Category',
                    'Total Applications',
                    'Total Requested Days',
                    'Approved Working Days',
                  ]}
                >
                  {report.summary.byLeaveType.map((row) => (
                    <tr key={row.typeName}>
                      <td data-label="Leave Category">
                        <strong>{row.typeName}</strong>
                      </td>
                      <td data-label="Total Applications">{row.applications}</td>
                      <td data-label="Total Requested Days">
                        {row.totalDays} day(s)
                      </td>
                      <td data-label="Approved Working Days">
                        {row.approvedDays} day(s)
                      </td>
                    </tr>
                  ))}
                </ResponsiveTable>
              </Card>
            )}

          <Card
            title={`Detailed Leave Transactions (${report.rows.length} Record${
              report.rows.length === 1 ? '' : 's'
            })`}
          >
            {report.rows.length > 0 ? (
              <ResponsiveTable
                headers={[
                  'Employee',
                  'Department',
                  'Leave Type',
                  'Inclusive Dates',
                  'Days',
                  'Status',
                  'Reviewer & Remarks',
                ]}
              >
                {report.rows.map((r) => (
                  <tr key={r._id}>
                    <td data-label="Employee">
                      <strong>
                        {r.applicant ? r.applicant.name : 'Unknown'}
                      </strong>
                      <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                        {r.applicant ? r.applicant.position : ''}
                      </div>
                    </td>
                    <td data-label="Department">
                      {r.applicant ? r.applicant.department : '—'}
                    </td>
                    <td data-label="Leave Type">
                      {r.leaveType ? r.leaveType.typeName : '—'}
                    </td>
                    <td data-label="Inclusive Dates">
                      {formatDate(r.startDate)} – {formatDate(r.endDate)}
                    </td>
                    <td data-label="Days">{r.numberOfDays}d</td>
                    <td data-label="Status">
                      <StatusBadge status={r.status} />
                    </td>
                    <td data-label="Reviewer & Remarks">
                      {r.reviewedBy ? (
                        <div>
                          <strong>{r.reviewedBy.name}</strong>
                          {r.adminRemarks ? `: ${r.adminRemarks}` : ''}
                        </div>
                      ) : (
                        <span className="text-muted">Pending review</span>
                      )}
                    </td>
                  </tr>
                ))}
              </ResponsiveTable>
            ) : (
              <EmptyState
                title="No report rows match filters"
                message="Adjust the report filters above to include more leave applications."
              />
            )}
          </Card>
        </>
      )}
    </PageContainer>
  );
}

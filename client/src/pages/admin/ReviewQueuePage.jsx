import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { listApplicationsApi } from '../../api/applications';
import { listLeaveTypesApi } from '../../api/leaveTypes';
import { useFetch } from '../../hooks/useFetch';
import { useDebounce } from '../../hooks/useDebounce';
import PageContainer from '../../components/layout/PageContainer';
import PageTitle from '../../components/layout/PageTitle';
import FormField from '../../components/ui/FormField';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import LoadingState from '../../components/ui/LoadingState';
import ErrorState from '../../components/ui/ErrorState';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import LeaveApplicationTable from '../../components/features/LeaveApplicationTable';
import { CEIT_DEPARTMENTS } from '../../components/features/dateFormatters';

export default function ReviewQueuePage() {
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [leaveType, setLeaveType] = useState('');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search, 300);

  const { data: leaveTypesData } = useFetch(
    (signal) => listLeaveTypesApi({ all: 'true' }, signal).then((r) => r.data || []),
    []
  );

  const { data, loading, error, refetch } = useFetch(
    (signal) =>
      listApplicationsApi(
        {
          status: 'Pending',
          sort: 'createdAt', // Oldest first for fair FIFO review
          q: debouncedSearch,
          department,
          leaveType,
          page,
          limit: 10,
        },
        signal
      ),
    [debouncedSearch, department, leaveType, page]
  );

  return (
    <PageContainer>
      <PageTitle
        title="Pending Leave Review Queue"
        subtitle="Pending applications ordered oldest-first (FIFO). Select any application to inspect details, view attachments, and approve or reject."
        actions={
          <Link to="/admin/applications" className="btn btn--secondary">
            View All Applications
          </Link>
        }
      />

      <div className="filter-bar" role="search" aria-label="Filter pending queue">
        <FormField id="rq-search" label="Search Applicant or Reason">
          <Input
            id="rq-search"
            placeholder="Name, email, or reason…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </FormField>

        <FormField id="rq-dept" label="Department">
          <Select
            id="rq-dept"
            value={department}
            onChange={(e) => {
              setDepartment(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All CEIT Departments</option>
            {CEIT_DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField id="rq-type" label="Leave Type">
          <Select
            id="rq-type"
            value={leaveType}
            onChange={(e) => {
              setLeaveType(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Leave Types</option>
            {(leaveTypesData || []).map((lt) => (
              <option key={lt._id} value={lt._id}>
                {lt.typeName}
              </option>
            ))}
          </Select>
        </FormField>

        <div>
          <Button
            variant="secondary"
            block
            onClick={() => {
              setSearch('');
              setDepartment('');
              setLeaveType('');
              setPage(1);
            }}
          >
            Reset
          </Button>
        </div>
      </div>

      {loading && <LoadingState message="Loading pending leave applications…" />}
      {!loading && error && <ErrorState message={error} onRetry={refetch} />}

      {!loading && !error && data && (
        <>
          {data.data && data.data.length > 0 ? (
            <>
              <LeaveApplicationTable
                items={data.data}
                basePath="/admin/applications"
                showApplicant
              />
              <Pagination
                page={data.page}
                totalPages={data.totalPages}
                total={data.total}
                onChange={setPage}
              />
            </>
          ) : (
            <EmptyState
              title="No pending leave applications"
              message="All leave requests matching your filters have been processed."
              action={
                <Link to="/admin/applications" className="btn btn--secondary">
                  Browse All Applications
                </Link>
              }
            />
          )}
        </>
      )}
    </PageContainer>
  );
}

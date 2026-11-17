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

export default function AdminApplicationsPage() {
  const [status, setStatus] = useState('');
  const [leaveType, setLeaveType] = useState('');
  const [department, setDepartment] = useState('');
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sort, setSort] = useState('-createdAt');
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
          status,
          leaveType,
          department,
          q: debouncedSearch,
          from,
          to,
          sort,
          page,
          limit: 10,
        },
        signal
      ),
    [status, leaveType, department, debouncedSearch, from, to, sort, page]
  );

  const handleReset = () => {
    setStatus('');
    setLeaveType('');
    setDepartment('');
    setSearch('');
    setFrom('');
    setTo('');
    setSort('-createdAt');
    setPage(1);
  };

  return (
    <PageContainer>
      <PageTitle
        title="All Employee Leave Applications"
        subtitle="Comprehensive registry of Pending, Approved, and Rejected leave applications across CEIT."
        actions={
          <>
            <Link to="/admin/review" className="btn btn--primary">
              Review Pending Queue
            </Link>
            <Link to="/admin/reports" className="btn btn--secondary">
              Export / Print Report
            </Link>
          </>
        }
      />

      <div className="filter-bar" role="search" aria-label="Filter all applications">
        <FormField id="all-q" label="Search">
          <Input
            id="all-q"
            placeholder="Employee name or reason…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </FormField>

        <FormField id="all-status" label="Status">
          <Select
            id="all-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </Select>
        </FormField>

        <FormField id="all-type" label="Leave Type">
          <Select
            id="all-type"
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

        <FormField id="all-dept" label="Department">
          <Select
            id="all-dept"
            value={department}
            onChange={(e) => {
              setDepartment(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Departments</option>
            {CEIT_DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField id="all-from" label="Start Date From">
          <Input
            id="all-from"
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
          />
        </FormField>

        <FormField id="all-to" label="End Date To">
          <Input
            id="all-to"
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
          />
        </FormField>

        <FormField id="all-sort" label="Sort Order">
          <Select
            id="all-sort"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="-createdAt">Newest Filed</option>
            <option value="createdAt">Oldest Filed</option>
            <option value="-startDate">Start Date (Newest)</option>
            <option value="startDate">Start Date (Oldest)</option>
          </Select>
        </FormField>

        <div>
          <Button variant="secondary" block onClick={handleReset}>
            Reset Filters
          </Button>
        </div>
      </div>

      {loading && <LoadingState message="Loading leave application records…" />}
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
              title="No applications found"
              message="No leave applications matched your filter criteria."
            />
          )}
        </>
      )}
    </PageContainer>
  );
}

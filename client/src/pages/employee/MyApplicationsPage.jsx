import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { listApplicationsApi } from '../../api/applications';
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

export default function MyApplicationsPage() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('-createdAt');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search, 300);

  const { data, loading, error, refetch } = useFetch(
    (signal) =>
      listApplicationsApi(
        {
          status,
          q: debouncedSearch,
          sort,
          page,
          limit: 10,
        },
        signal
      ),
    [status, debouncedSearch, sort, page]
  );

  const handleReset = () => {
    setStatus('');
    setSearch('');
    setSort('-createdAt');
    setPage(1);
  };

  return (
    <PageContainer>
      <PageTitle
        title="My Leave Applications"
        subtitle="Track the real-time status of your submitted leave requests and review administrator remarks."
        actions={
          <Link to="/apply" className="btn btn--primary">
            + Apply for Leave
          </Link>
        }
      />

      <div className="filter-bar" role="search" aria-label="Filter applications">
        <FormField id="my-search" label="Search Reason">
          <Input
            id="my-search"
            placeholder="Search by reason keywords…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </FormField>

        <FormField id="my-status" label="Filter by Status">
          <Select
            id="my-status"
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

        <FormField id="my-sort" label="Sort Order">
          <Select
            id="my-sort"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="-createdAt">Newest Filed First</option>
            <option value="createdAt">Oldest Filed First</option>
            <option value="-startDate">Start Date (Latest)</option>
            <option value="startDate">Start Date (Earliest)</option>
          </Select>
        </FormField>

        <div>
          <Button variant="secondary" block onClick={handleReset}>
            Reset
          </Button>
        </div>
      </div>

      {loading && <LoadingState message="Loading your leave history…" />}
      {!loading && error && <ErrorState message={error} onRetry={refetch} />}

      {!loading && !error && data && (
        <>
          {data.data && data.data.length > 0 ? (
            <>
              <LeaveApplicationTable
                items={data.data}
                basePath="/applications"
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
              title="No matching leave applications"
              message="No leave applications matched your current filter settings, or you have not filed a request yet."
              action={
                <Link to="/apply" className="btn btn--primary">
                  Apply for Leave
                </Link>
              }
            />
          )}
        </>
      )}
    </PageContainer>
  );
}

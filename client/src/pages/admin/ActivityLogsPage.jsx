import React, { useState } from 'react';
import { listActivityLogsApi } from '../../api/logs';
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
import ActivityLogTable from '../../components/features/ActivityLogTable';

const AUDIT_ACTIONS = [
  'LOGIN_SUCCESS',
  'LOGIN_FAILED',
  'LOGOUT',
  'REGISTER',
  'PASSWORD_CHANGED',
  'USER_CREATED',
  'USER_UPDATED',
  'USER_DELETED',
  'ACCOUNT_APPROVED',
  'ACCOUNT_REJECTED',
  'LEAVE_SUBMITTED',
  'LEAVE_UPDATED',
  'LEAVE_CANCELLED',
  'LEAVE_DELETED',
  'LEAVE_APPROVED',
  'LEAVE_REJECTED',
  'LEAVETYPE_CREATED',
  'LEAVETYPE_UPDATED',
  'LEAVETYPE_DELETED',
  'REPORT_GENERATED',
  'ACCESS_DENIED',
];

export default function ActivityLogsPage() {
  const [action, setAction] = useState('');
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search, 300);

  const { data, loading, error, refetch } = useFetch(
    (signal) =>
      listActivityLogsApi(
        {
          action,
          q: debouncedSearch,
          from,
          to,
          page,
          limit: 20,
        },
        signal
      ),
    [action, debouncedSearch, from, to, page]
  );

  const handleReset = () => {
    setAction('');
    setSearch('');
    setFrom('');
    setTo('');
    setPage(1);
  };

  return (
    <PageContainer>
      <PageTitle
        title="Security & Activity Audit Logs"
        subtitle="Immutable audit trail of logins, failed authentication attempts, leave submissions, approvals/rejections, and access control events."
      />

      <div className="filter-bar" role="search" aria-label="Filter activity logs">
        <FormField id="log-q" label="Search Actor or Details">
          <Input
            id="log-q"
            placeholder="User name or details…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </FormField>

        <FormField id="log-action" label="Event Action">
          <Select
            id="log-action"
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Security Events</option>
            {AUDIT_ACTIONS.map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField id="log-from" label="From Date">
          <Input
            id="log-from"
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
          />
        </FormField>

        <FormField id="log-to" label="To Date">
          <Input
            id="log-to"
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
          />
        </FormField>

        <div>
          <Button variant="secondary" block onClick={handleReset}>
            Reset
          </Button>
        </div>
      </div>

      {loading && <LoadingState message="Loading security activity logs…" />}
      {!loading && error && <ErrorState message={error} onRetry={refetch} />}

      {!loading && !error && data && (
        <>
          {data.data && data.data.length > 0 ? (
            <>
              <ActivityLogTable items={data.data} />
              <Pagination
                page={data.page}
                totalPages={data.totalPages}
                total={data.total}
                onChange={setPage}
              />
            </>
          ) : (
            <EmptyState
              title="No activity logs found"
              message="No audit log entries matched your current filter settings."
            />
          )}
        </>
      )}
    </PageContainer>
  );
}

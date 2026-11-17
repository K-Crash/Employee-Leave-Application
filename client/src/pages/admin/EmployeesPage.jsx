import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  listUsersApi,
  updateUserApi,
  deleteUserApi,
} from '../../api/users';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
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
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import EmployeeTable from '../../components/features/EmployeeTable';
import { CEIT_DEPARTMENTS } from '../../components/features/dateFormatters';

export default function EmployeesPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [role, setRole] = useState('');
  const [isActive, setIsActive] = useState('');
  const [page, setPage] = useState(1);

  const [toggleTarget, setToggleTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  const { data, loading, error, refetch } = useFetch(
    (signal) =>
      listUsersApi(
        {
          q: debouncedSearch,
          department,
          role,
          isActive,
          page,
          limit: 10,
        },
        signal
      ),
    [debouncedSearch, department, role, isActive, page]
  );

  const handleConfirmToggle = async () => {
    if (!toggleTarget) return;
    setActionLoading(true);
    try {
      await updateUserApi(toggleTarget._id, {
        isActive: !toggleTarget.isActive,
      });
      showToast(
        `${toggleTarget.name} has been ${
          toggleTarget.isActive ? 'deactivated' : 'activated'
        }.`,
        'success'
      );
      setToggleTarget(null);
      refetch();
    } catch (err) {
      showToast(err.message || 'Failed to update account status.', 'error');
      setToggleTarget(null);
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setActionLoading(true);
    try {
      await deleteUserApi(deleteTarget._id);
      showToast(`Deleted user account for ${deleteTarget.name}.`, 'success');
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      showToast(err.message || 'Could not delete user.', 'error');
      setDeleteTarget(null);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <PageContainer>
      <PageTitle
        title="CEIT Employees & Accounts"
        subtitle="Manage professors, instructors, university staff, and administrator accounts."
        actions={
          <Link to="/admin/employees/new" className="btn btn--primary">
            + Add New Employee
          </Link>
        }
      />

      <div className="filter-bar" role="search" aria-label="Filter employees">
        <FormField id="emp-q" label="Search Name or Email">
          <Input
            id="emp-q"
            placeholder="Name, email, or position…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </FormField>

        <FormField id="emp-dept-filter" label="Department">
          <Select
            id="emp-dept-filter"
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

        <FormField id="emp-role-filter" label="Role">
          <Select
            id="emp-role-filter"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Roles</option>
            <option value="employee">Employee</option>
            <option value="admin">Administrator</option>
          </Select>
        </FormField>

        <FormField id="emp-active-filter" label="Account Status">
          <Select
            id="emp-active-filter"
            value={isActive}
            onChange={(e) => {
              setIsActive(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Accounts</option>
            <option value="true">Active Only</option>
            <option value="false">Inactive Only</option>
          </Select>
        </FormField>

        <div>
          <Button
            variant="secondary"
            block
            onClick={() => {
              setSearch('');
              setDepartment('');
              setRole('');
              setIsActive('');
              setPage(1);
            }}
          >
            Reset
          </Button>
        </div>
      </div>

      {loading && <LoadingState message="Loading employee directory…" />}
      {!loading && error && <ErrorState message={error} onRetry={refetch} />}

      {!loading && !error && data && (
        <>
          {data.data && data.data.length > 0 ? (
            <>
              <EmployeeTable
                users={data.data}
                currentUserId={currentUser?._id}
                onToggleActive={setToggleTarget}
                onDelete={setDeleteTarget}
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
              title="No employees found"
              message="No user accounts matched your search criteria."
            />
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={
          toggleTarget?.isActive
            ? 'Deactivate Employee Account'
            : 'Activate Employee Account'
        }
        message={
          toggleTarget?.isActive
            ? `Deactivating ${toggleTarget?.name} will prevent them from signing in while preserving their historical leave records.`
            : `Re-activating ${toggleTarget?.name} will allow them to sign in and file leave requests again.`
        }
        confirmLabel={toggleTarget?.isActive ? 'Deactivate' : 'Activate'}
        variant={toggleTarget?.isActive ? 'danger' : 'primary'}
        loading={actionLoading}
        onConfirm={handleConfirmToggle}
        onCancel={() => setToggleTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete User Account"
        message={`Are you sure you want to delete ${deleteTarget?.name} (${deleteTarget?.email})? Note: users with existing leave applications cannot be deleted and should be deactivated instead.`}
        confirmLabel="Delete Account"
        variant="danger"
        loading={actionLoading}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </PageContainer>
  );
}

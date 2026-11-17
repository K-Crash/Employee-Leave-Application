import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  getUserByIdApi,
  createUserApi,
  updateUserApi,
} from '../../api/users';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import PageContainer from '../../components/layout/PageContainer';
import PageTitle from '../../components/layout/PageTitle';
import Card from '../../components/ui/Card';
import LoadingState from '../../components/ui/LoadingState';
import ErrorState from '../../components/ui/ErrorState';
import EmployeeForm from '../../components/features/EmployeeForm';

export default function EmployeeFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const { data: userRecord, loading, error, refetch } = useFetch(
    (signal) => {
      if (!isEdit) return Promise.resolve(null);
      return getUserByIdApi(id, signal).then((res) => res.data);
    },
    [id, isEdit]
  );

  const handleSubmit = async (payload) => {
    if (isEdit) {
      await updateUserApi(id, payload);
      showToast('Employee account updated successfully.', 'success');
    } else {
      await createUserApi(payload);
      showToast('Employee account created successfully.', 'success');
    }
    navigate('/admin/employees');
  };

  return (
    <PageContainer>
      <PageTitle
        title={isEdit ? 'Edit Employee Account' : 'Create New Employee Account'}
        subtitle={
          isEdit
            ? `Updating account record for ${userRecord?.name || id}`
            : 'Add a new professor, instructor, staff member, or administrator account.'
        }
        actions={
          <Link to="/admin/employees" className="btn btn--secondary">
            ← Back to Employees
          </Link>
        }
      />

      {isEdit && loading && (
        <LoadingState message="Loading employee profile…" />
      )}
      {isEdit && !loading && error && (
        <ErrorState message={error} onRetry={refetch} />
      )}

      {(!isEdit || (!loading && !error && userRecord)) && (
        <Card title="Account Credentials & Department Assignment">
          <EmployeeForm
            initialValues={userRecord}
            isEdit={isEdit}
            onSubmit={handleSubmit}
            onCancel={() => navigate('/admin/employees')}
          />
        </Card>
      )}
    </PageContainer>
  );
}

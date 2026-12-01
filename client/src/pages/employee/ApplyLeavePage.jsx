import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { listLeaveTypesApi } from '../../api/leaveTypes';
import {
  createApplicationApi,
  getMyBalancesApi,
} from '../../api/applications';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import PageContainer from '../../components/layout/PageContainer';
import PageTitle from '../../components/layout/PageTitle';
import Card from '../../components/ui/Card';
import LoadingState from '../../components/ui/LoadingState';
import ErrorState from '../../components/ui/ErrorState';
import LeaveApplicationForm from '../../components/features/LeaveApplicationForm';

export default function ApplyLeavePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const preselectKeyword = searchParams.get('leaveType') || '';

  const { data, loading, error, refetch } = useFetch(async (signal) => {
    const [ltRes, balRes] = await Promise.all([
      listLeaveTypesApi({}, signal),
      getMyBalancesApi({}, signal),
    ]);
    return {
      leaveTypes: ltRes.data || [],
      balances: balRes.data || [],
    };
  }, []);

  const handleCreate = async (formData) => {
    const res = await createApplicationApi(formData);
    showToast('Leave application submitted successfully!', 'success');
    navigate(`/applications/${res.data._id}`);
  };

  const preselectedType =
    data && preselectKeyword
      ? data.leaveTypes.find((lt) =>
          lt.typeName.toLowerCase().includes(preselectKeyword.toLowerCase())
        )
      : null;

  return (
    <PageContainer>
      <PageTitle
        title="Apply for Leave"
        subtitle="Complete the online CEIT Leave Application Form. Your request will be routed to the Dean's Office review queue."
      />

      {loading && <LoadingState message="Loading leave categories and balances…" />}
      {!loading && error && <ErrorState message={error} onRetry={refetch} />}

      {!loading && !error && data && (
        <Card title="Leave Application Details">
          <LeaveApplicationForm
            employee={user}
            leaveTypes={data.leaveTypes}
            balances={data.balances}
            preselectedLeaveTypeId={preselectedType ? preselectedType._id : ''}
            onSubmit={handleCreate}
            onCancel={() => navigate('/dashboard')}
            submitLabel="Submit Leave Application"
          />
        </Card>
      )}
    </PageContainer>
  );
}

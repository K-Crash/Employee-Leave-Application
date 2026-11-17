import React from 'react';
import { useNavigate } from 'react-router-dom';
import { listLeaveTypesApi } from '../../api/leaveTypes';
import {
  createApplicationApi,
  getMyBalancesApi,
} from '../../api/applications';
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
  const { showToast } = useToast();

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
            leaveTypes={data.leaveTypes}
            balances={data.balances}
            onSubmit={handleCreate}
            onCancel={() => navigate('/dashboard')}
            submitLabel="Submit Leave Application"
          />
        </Card>
      )}
    </PageContainer>
  );
}

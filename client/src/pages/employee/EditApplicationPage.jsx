import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  getApplicationByIdApi,
  updateApplicationApi,
  getMyBalancesApi,
} from '../../api/applications';
import { listLeaveTypesApi } from '../../api/leaveTypes';
import { useFetch } from '../../hooks/useFetch';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import PageContainer from '../../components/layout/PageContainer';
import PageTitle from '../../components/layout/PageTitle';
import Card from '../../components/ui/Card';
import LoadingState from '../../components/ui/LoadingState';
import ErrorState from '../../components/ui/ErrorState';
import LeaveApplicationForm from '../../components/features/LeaveApplicationForm';

export default function EditApplicationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const { data, loading, error, refetch } = useFetch(async (signal) => {
    const [appRes, ltRes, balRes] = await Promise.all([
      getApplicationByIdApi(id, signal),
      listLeaveTypesApi({}, signal),
      getMyBalancesApi({}, signal),
    ]);
    return {
      application: appRes.data,
      leaveTypes: ltRes.data || [],
      balances: balRes.data || [],
    };
  }, [id]);

  const handleUpdate = async (formData) => {
    await updateApplicationApi(id, formData);
    showToast('Leave application updated successfully.', 'success');
    navigate(`/applications/${id}`);
  };

  return (
    <PageContainer>
      <PageTitle
        title="Edit Pending Leave Application"
        subtitle={`Updating Application Reference #${id}`}
        actions={
          <Link to={`/applications/${id}`} className="btn btn--secondary">
            ← Back to Details
          </Link>
        }
      />

      {loading && <LoadingState message="Loading application for editing…" />}
      {!loading && error && <ErrorState message={error} onRetry={refetch} />}

      {!loading && !error && data && data.application && (
        <>
          {data.application.status !== 'Pending' ? (
            <ErrorState
              title="Application Cannot Be Edited"
              message={`This application has already been ${data.application.status.toLowerCase()} and is now read-only.`}
            />
          ) : (
            <Card title="Modify Leave Request">
              <LeaveApplicationForm
                employee={user}
                leaveTypes={data.leaveTypes}
                balances={data.balances}
                initialValues={data.application}
                onSubmit={handleUpdate}
                onCancel={() => navigate(`/applications/${id}`)}
                submitLabel="Save Updated Application"
              />
            </Card>
          )}
        </>
      )}
    </PageContainer>
  );
}

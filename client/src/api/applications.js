import { apiRequest, buildApiUrl } from './http';

export function listApplicationsApi(params = {}, signal) {
  return apiRequest('/applications', {
    method: 'GET',
    params,
    signal,
  });
}

export function getApplicationByIdApi(id, signal) {
  return apiRequest(`/applications/${id}`, {
    method: 'GET',
    signal,
  });
}

export function createApplicationApi(formData) {
  return apiRequest('/applications', {
    method: 'POST',
    body: formData,
  });
}

export function updateApplicationApi(id, formDataOrPayload) {
  return apiRequest(`/applications/${id}`, {
    method: 'PUT',
    body: formDataOrPayload,
  });
}

export function reviewApplicationApi(id, payload) {
  return apiRequest(`/applications/${id}/review`, {
    method: 'PATCH',
    body: payload,
  });
}

export function deleteApplicationApi(id) {
  return apiRequest(`/applications/${id}`, {
    method: 'DELETE',
  });
}

export function getMyBalancesApi(params = {}, signal) {
  return apiRequest('/applications/balance/me', {
    method: 'GET',
    params,
    signal,
  });
}

export function getDocumentUrl(applicationId, download = false) {
  return buildApiUrl(
    `/applications/${applicationId}/document`,
    download ? { download: 'true' } : undefined
  );
}

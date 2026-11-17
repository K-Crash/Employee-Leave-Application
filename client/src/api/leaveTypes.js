import { apiRequest } from './http';

export function listLeaveTypesApi(params = {}, signal) {
  return apiRequest('/leave-types', {
    method: 'GET',
    params,
    signal,
  });
}

export function getLeaveTypeByIdApi(id, signal) {
  return apiRequest(`/leave-types/${id}`, {
    method: 'GET',
    signal,
  });
}

export function createLeaveTypeApi(payload) {
  return apiRequest('/leave-types', {
    method: 'POST',
    body: payload,
  });
}

export function updateLeaveTypeApi(id, payload) {
  return apiRequest(`/leave-types/${id}`, {
    method: 'PUT',
    body: payload,
  });
}

export function deleteLeaveTypeApi(id) {
  return apiRequest(`/leave-types/${id}`, {
    method: 'DELETE',
  });
}

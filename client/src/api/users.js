import { apiRequest } from './http';

export function listUsersApi(params = {}, signal) {
  return apiRequest('/users', {
    method: 'GET',
    params,
    signal,
  });
}

export function getUserByIdApi(id, signal) {
  return apiRequest(`/users/${id}`, {
    method: 'GET',
    signal,
  });
}

export function createUserApi(payload) {
  return apiRequest('/users', {
    method: 'POST',
    body: payload,
  });
}

export function updateUserApi(id, payload) {
  return apiRequest(`/users/${id}`, {
    method: 'PUT',
    body: payload,
  });
}

export function verifyUserAccountApi(id, payload) {
  return apiRequest(`/users/${id}/verify`, {
    method: 'PATCH',
    body: payload,
  });
}

export function deleteUserApi(id) {
  return apiRequest(`/users/${id}`, {
    method: 'DELETE',
  });
}

export function getUserApplicationsApi(id, signal) {
  return apiRequest(`/users/${id}/applications`, {
    method: 'GET',
    signal,
  });
}

export function updateMyProfileApi(payload) {
  return apiRequest('/users/me/profile', {
    method: 'PATCH',
    body: payload,
  });
}

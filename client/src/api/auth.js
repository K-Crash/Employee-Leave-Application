import { apiRequest } from './http';

export function loginApi(credentials) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: credentials,
    skipUnauthorizedRedirect: true,
  });
}

export function registerApi(payload) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: payload,
    skipUnauthorizedRedirect: true,
  });
}

export function logoutApi() {
  return apiRequest('/auth/logout', {
    method: 'POST',
    skipUnauthorizedRedirect: true,
  });
}

export function getMeApi(signal) {
  return apiRequest('/auth/me', {
    method: 'GET',
    signal,
    skipUnauthorizedRedirect: true,
  });
}

export function changePasswordApi(payload) {
  return apiRequest('/auth/change-password', {
    method: 'PATCH',
    body: payload,
  });
}

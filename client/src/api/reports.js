import { apiRequest, buildApiUrl } from './http';

export function getAdminDashboardApi(signal) {
  return apiRequest('/dashboard/admin', {
    method: 'GET',
    signal,
  });
}

export function getEmployeeDashboardApi(signal) {
  return apiRequest('/dashboard/employee', {
    method: 'GET',
    signal,
  });
}

export function getLeaveReportApi(params = {}, signal) {
  return apiRequest('/reports/leaves', {
    method: 'GET',
    params,
    signal,
  });
}

export function getLeaveReportCsvUrl(params = {}) {
  return buildApiUrl('/reports/leaves', { ...params, format: 'csv' });
}

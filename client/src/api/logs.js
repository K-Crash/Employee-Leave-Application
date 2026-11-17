import { apiRequest } from './http';

export function listActivityLogsApi(params = {}, signal) {
  return apiRequest('/logs', {
    method: 'GET',
    params,
    signal,
  });
}

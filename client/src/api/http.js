const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

let unauthorizedCallback = null;

export function setOnUnauthorized(fn) {
  unauthorizedCallback = fn;
}

export function buildApiUrl(path, params) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const fullPath = `${BASE_URL}/api${cleanPath}`;

  if (!params || Object.keys(params).length === 0) {
    return fullPath;
  }

  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      search.append(key, String(value));
    }
  });

  const queryString = search.toString();
  return queryString ? `${fullPath}?${queryString}` : fullPath;
}

export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    params,
    signal,
    skipUnauthorizedRedirect = false,
  } = options;

  const headers = {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };

  let requestBody;
  if (body instanceof FormData) {
    // Do not set Content-Type manually for FormData; browser injects multipart boundary
    requestBody = body;
  } else if (body !== undefined && body !== null) {
    headers['Content-Type'] = 'application/json';
    requestBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(buildApiUrl(path, params), {
      method,
      headers,
      body: requestBody,
      credentials: 'include',
      signal,
    });
  } catch (networkErr) {
    if (networkErr && networkErr.name === 'AbortError') {
      throw networkErr;
    }
    const err = new Error(
      'Unable to reach the server. Please check your connection or verify the API server is running.'
    );
    err.status = 0;
    err.errors = [];
    throw err;
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch (_e) {
      payload = null;
    }
  }

  if (!response.ok) {
    if (
      response.status === 401 &&
      !skipUnauthorizedRedirect &&
      typeof unauthorizedCallback === 'function'
    ) {
      unauthorizedCallback();
    }

    const err = new Error(
      (payload && payload.message) ||
        `Request failed with status ${response.status}.`
    );
    err.status = response.status;
    err.errors = (payload && Array.isArray(payload.errors) && payload.errors) || [];
    throw err;
  }

  return payload;
}

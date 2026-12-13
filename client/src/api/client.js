const TOKEN_KEY = 'devtrack_token';
const ORG_KEY = 'devtrack_org_id';
const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export class ApiError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function getStoredOrgId() {
  return localStorage.getItem(ORG_KEY);
}

export function setStoredOrgId(orgId) {
  if (orgId) {
    localStorage.setItem(ORG_KEY, orgId);
  } else {
    localStorage.removeItem(ORG_KEY);
  }
}

/**
 * Shared HTTP client injecting Bearer JWT and active X-Organization-Id headers,
 * normalizing `{ data, meta }` and `{ error }` responses.
 */
export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, orgId, skipAuthRedirect = false, signal } = options;

  const headers = {
    Accept: 'application/json'
  };

  const token = getStoredToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const effectiveOrgId = orgId !== undefined ? orgId : getStoredOrgId();
  if (effectiveOrgId) {
    headers['X-Organization-Id'] = effectiveOrgId;
  }

  let serializedBody;
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    serializedBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: serializedBody,
      signal
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw err;
    }
    throw new ApiError(0, 'Unable to reach the server. Check your connection and retry.');
  }

  if (response.status === 204) {
    return { data: null, meta: null };
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message = payload?.error?.message || `Request failed (${response.status}).`;
    const details = payload?.error?.details || null;
    if (response.status === 401 && !skipAuthRedirect) {
      window.dispatchEvent(new CustomEvent('devtrack:unauthorized'));
    }
    throw new ApiError(response.status, message, details);
  }

  return {
    data: payload?.data ?? null,
    meta: payload?.meta ?? null
  };
}

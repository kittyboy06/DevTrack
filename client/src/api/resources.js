import { apiRequest } from './client.js';

function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      sp.set(key, String(value));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const authApi = {
  register: (body) =>
    apiRequest('/auth/register', { method: 'POST', body, orgId: null, skipAuthRedirect: true }),
  login: (body) =>
    apiRequest('/auth/login', { method: 'POST', body, orgId: null, skipAuthRedirect: true }),
  me: () => apiRequest('/auth/me', { orgId: null })
};

export const orgApi = {
  list: () => apiRequest('/organizations', { orgId: null }),
  create: (body) => apiRequest('/organizations', { method: 'POST', body, orgId: null }),
  listMembers: (orgId) => apiRequest(`/organizations/${orgId}/members`, { orgId: null }),
  addMember: (orgId, body) =>
    apiRequest(`/organizations/${orgId}/members`, { method: 'POST', body, orgId: null }),
  updateMemberRole: (orgId, memberId, body) =>
    apiRequest(`/organizations/${orgId}/members/${memberId}`, {
      method: 'PATCH',
      body,
      orgId: null
    }),
  removeMember: (orgId, memberId) =>
    apiRequest(`/organizations/${orgId}/members/${memberId}`, {
      method: 'DELETE',
      orgId: null
    })
};

export const teamApi = {
  list: (orgId) => apiRequest(`/organizations/${orgId}/teams`, { orgId: null }),
  create: (orgId, body) =>
    apiRequest(`/organizations/${orgId}/teams`, { method: 'POST', body, orgId: null }),
  update: (orgId, teamId, body) =>
    apiRequest(`/organizations/${orgId}/teams/${teamId}`, {
      method: 'PATCH',
      body,
      orgId: null
    })
};

export const projectApi = {
  list: (params) => apiRequest(`/projects${buildQuery(params)}`),
  get: (id) => apiRequest(`/projects/${id}`),
  create: (body) => apiRequest('/projects', { method: 'POST', body }),
  update: (id, body) => apiRequest(`/projects/${id}`, { method: 'PATCH', body }),
  archive: (id) => apiRequest(`/projects/${id}`, { method: 'DELETE' })
};

export const taskApi = {
  list: (params) => apiRequest(`/tasks${buildQuery(params)}`),
  get: (id) => apiRequest(`/tasks/${id}`),
  create: (body) => apiRequest('/tasks', { method: 'POST', body }),
  update: (id, body) => apiRequest(`/tasks/${id}`, { method: 'PATCH', body }),
  remove: (id) => apiRequest(`/tasks/${id}`, { method: 'DELETE' })
};

export const dashboardApi = {
  summary: (params) => apiRequest(`/dashboard${buildQuery(params)}`)
};

export const activityApi = {
  list: (params) => apiRequest(`/activity${buildQuery(params)}`)
};

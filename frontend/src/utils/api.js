// In dev, leave BASE_URL empty so requests go through the Vite proxy (/api → localhost:8000).
// In production, set VITE_API_URL to your deployed backend URL.
const BASE_URL = import.meta.env.VITE_API_URL || '';

/**
 * Thin wrapper around fetch with JWT injection and error handling.
 */
async function request(path, options = {}) {
  const token = localStorage.getItem('access_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(error.detail || 'Request failed');
  }

  if (res.status === 204) return null;
  return res.json();
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const api = {
  // Auth
  register: (email, password, full_name, role = 'user', admin_code = '') =>
    request('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, full_name, role, admin_code }),
    }),

  login: (email, password) => {
    const form = new URLSearchParams({ username: email, password });
    return fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    }).then(r => r.ok ? r.json() : r.json().then(e => Promise.reject(new Error(e.detail || 'Login failed'))));
  },

  googleAuth: (credential) =>
    request('/api/v1/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    }),

  me: () => request('/api/v1/auth/me'),

  // Profile
  updateProfile: (data) =>
    request('/api/v1/users/me', { method: 'PATCH', body: JSON.stringify(data) }),

  changePassword: (old_password, new_password) =>
    request(`/api/v1/users/me/change-password?old_password=${encodeURIComponent(old_password)}&new_password=${encodeURIComponent(new_password)}`, { method: 'POST' }),

  // Documents
  uploadDocument: (file) => {
    const token = localStorage.getItem('access_token');
    const formData = new FormData();
    formData.append('file', file);
    return fetch(`${BASE_URL}/api/v1/documents/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    }).then(r => r.ok ? r.json() : r.json().then(e => Promise.reject(new Error(e.detail || 'Upload failed'))));
  },

  listDocuments: () => request('/api/v1/documents/'),
  deleteDocument: (id) => request(`/api/v1/documents/${id}`, { method: 'DELETE' }),

  // Chat
  sendMessage: (message, session_id = null) =>
    request('/api/v1/chat/', {
      method: 'POST',
      body: JSON.stringify({ message, session_id }),
    }),

  listSessions: () => request('/api/v1/chat/sessions'),
  getMessages: (session_id) => request(`/api/v1/chat/sessions/${session_id}/messages`),
  deleteSession: (session_id) => request(`/api/v1/chat/sessions/${session_id}`, { method: 'DELETE' }),

  // Admin
  adminListUsers: () => request('/api/v1/admin/users'),
  adminUpdateUser: (id, data) =>
    request(`/api/v1/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  adminDeleteUser: (id) => request(`/api/v1/admin/users/${id}`, { method: 'DELETE' }),
  adminListDocuments: () => request('/api/v1/admin/documents'),
  adminStats: () => request('/api/v1/admin/stats'),
};

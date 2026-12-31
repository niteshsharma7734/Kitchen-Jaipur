const TOKEN_KEY = 'ak_admin_token';

export function getAdminToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAdminToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request(url, options = {}) {
  const token = getAdminToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const publicApi = {
  getMenu: () => request('/api/menu'),
  createOrder: (payload) =>
    request('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
};

export const adminApi = {
  login: (username, password) =>
    request('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  logout: () => request('/api/admin/logout', { method: 'POST' }),
  me: () => request('/api/admin/me'),
  getStore: () => request('/api/admin/store'),
  createDish: (dish) =>
    request('/api/admin/menu', { method: 'POST', body: JSON.stringify(dish) }),
  updateDish: (id, patch) =>
    request(`/api/admin/menu/${id}`, { method: 'PUT', body: JSON.stringify(patch) }),
  deleteDish: (id) =>
    request(`/api/admin/menu/${id}`, { method: 'DELETE' }),
  saveCategories: (categories) =>
    request('/api/admin/categories', { method: 'PUT', body: JSON.stringify({ categories }) }),
  createOrder: (payload) =>
    request('/api/admin/orders', { method: 'POST', body: JSON.stringify(payload) }),
  updateOrder: (id, patch) =>
    request(`/api/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  deleteOrder: (id) =>
    request(`/api/admin/orders/${id}`, { method: 'DELETE' }),
  saveReelsBundle: (payload) =>
    request('/api/admin/reels', { method: 'PUT', body: JSON.stringify(payload) }),
  saveRecipes: (recipes) =>
    request('/api/admin/recipes', { method: 'PUT', body: JSON.stringify({ recipes }) }),
  saveSettings: (settings) =>
    request('/api/admin/settings', { method: 'PUT', body: JSON.stringify(settings) }),
  changePassword: (payload) =>
    request('/api/admin/password', { method: 'POST', body: JSON.stringify(payload) }),
  uploadImage: (filename, dataUrl) =>
    request('/api/admin/upload', {
      method: 'POST',
      body: JSON.stringify({ filename, dataUrl }),
    }),
  importBackup: (json) =>
    request('/api/admin/import', { method: 'POST', body: JSON.stringify(json) }),
  resetStore: (keepOrders = true) =>
    request('/api/admin/reset', {
      method: 'POST',
      body: JSON.stringify({ keepOrders }),
    }),
};

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

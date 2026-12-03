const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333/api';

export async function api(path, options = {}) {
  const token = localStorage.getItem('vossobaba_token');
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await response.json().catch(() => null);

  if (response.status === 401) {
    localStorage.removeItem('vossobaba_token');
    localStorage.removeItem('vossobaba_user');
  }

  if (!response.ok) {
    const error = new Error(data?.error?.message || 'Não foi possível concluir a operação.');
    error.code = data?.error?.code || 'REQUEST_ERROR';
    error.status = response.status;
    throw error;
  }
  return data;
}

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:3333/api' : '');

export async function api(path, options = {}) {
  if (!API_URL) {
    const error = new Error('VITE_API_URL não está configurada para este ambiente.');
    error.code = 'API_URL_NOT_CONFIGURED';
    throw error;
  }
  const token = localStorage.getItem('vossobaba_token');
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    const error = new Error('Não foi possível conectar à API. Verifique sua conexão e tente novamente.');
    error.code = 'NETWORK_ERROR';
    throw error;
  }
  const data = await response.json().catch(() => null);

  if (response.status === 401) {
    localStorage.removeItem('vossobaba_token');
    localStorage.removeItem('vossobaba_user');
    if (token) window.dispatchEvent(new Event('vossobaba:session-expired'));
  }

  if (!response.ok) {
    const error = new Error(data?.error?.message || 'Não foi possível concluir a operação.');
    error.code = data?.error?.code || 'REQUEST_ERROR';
    error.status = response.status;
    throw error;
  }
  return data;
}

import { api } from './api.js';

export async function getMe() {
  const result = await api('/users/me');
  return result.user;
}

export async function updateMe(user) {
  const result = await api('/users/me', {
    method: 'PATCH',
    body: JSON.stringify(user)
  });
  return result.user;
}

export async function uploadAvatar(file) {
  const body = new FormData();
  body.append('avatar', file);
  return api('/users/me/avatar', { method: 'POST', body });
}

export async function getMyStats() {
  const result = await api('/users/me/stats');
  return result.stats;
}

export async function deleteMe(credentials) {
  return api('/users/me', {
    method: 'DELETE',
    body: JSON.stringify(credentials)
  });
}

export async function getNotifications() {
  const result = await api('/users/me/notifications');
  return result.notifications;
}

export async function markNotificationsRead() {
  return api('/users/me/notifications/read-all', { method: 'PATCH' });
}

export async function markNotificationRead(id) {
  return api(`/users/me/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
}

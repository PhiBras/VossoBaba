import bcrypt from 'bcryptjs';
import { supabase } from '../config/supabase.js';
import { AppError } from '../utils/errors.js';
import { uploadAvatar as storeAvatar } from './storageService.js';

function throwOnError(error) {
  if (error) throw error;
}

function maskCpf(cpf) {
  if (!cpf) return null;
  const digits = cpf.replace(/\D/g, '');
  return digits.length === 11 ? `***.***.***-${digits.slice(-2)}` : '***.***.***-**';
}

export async function getMe(userId) {
  const { data, error } = await supabase.from('users')
    .select('id,name,email,phone,cpf,avatar_url,preferred_position,skill_level,pix_key,profile_complete,email_verified,phone_verified,notifications_enabled,theme_preference,fair_play_avg,attendance_score,games_played,strikes_total,created_at')
    .eq('id', userId).is('deleted_at', null).maybeSingle();
  throwOnError(error);
  if (!data) throw new AppError('USER_NOT_FOUND', 'Usuário não encontrado.', 404);
  return { ...data, cpf: maskCpf(data.cpf) };
}

export async function updateMe(userId, updates) {
  const { data, error } = await supabase.from('users').update(updates)
    .eq('id', userId).is('deleted_at', null)
    .select('id,name,email,phone,cpf,avatar_url,preferred_position,skill_level,pix_key,profile_complete,email_verified,phone_verified,notifications_enabled,theme_preference,fair_play_avg,attendance_score,games_played,strikes_total,created_at')
    .single();
  throwOnError(error);
  return { ...data, cpf: maskCpf(data.cpf) };
}

export async function updateAvatar(userId, file) {
  if (!file) throw new AppError('AVATAR_REQUIRED', 'Selecione uma imagem para enviar.', 422);
  const avatarUrl = await storeAvatar(file, userId);
  const { error } = await supabase.from('users').update({ avatar_url: avatarUrl })
    .eq('id', userId).is('deleted_at', null);
  throwOnError(error);
  return { avatar_url: avatarUrl };
}

export async function getStats(userId) {
  const { data: user, error: userError } = await supabase.from('users')
    .select('fair_play_avg,fair_play_count,attendance_score,games_played,strikes_total')
    .eq('id', userId).maybeSingle();
  throwOnError(userError);
  if (!user) throw new AppError('USER_NOT_FOUND', 'Usuário não encontrado.', 404);
  const [recentResult, badgeResult, strikeResult] = await Promise.all([
    supabase.from('match_players')
      .select('status,match:matches!inner(id,title,starts_at,status,venue:venues(name))')
      .eq('user_id', userId).in('status', ['confirmado', 'presente', 'furo'])
      .order('created_at', { ascending: false }),
    supabase.from('user_badges').select('code,level,earned_at')
      .eq('user_id', userId).order('earned_at', { ascending: false }),
    supabase.from('strikes')
      .select('id,source,penalty,created_at,match:matches(title,starts_at)')
      .eq('user_id', userId).order('created_at', { ascending: false }).limit(20)
  ]);
  throwOnError(recentResult.error);
  throwOnError(badgeResult.error);
  throwOnError(strikeResult.error);
  const attendanceScore = Number(user.attendance_score);
  const recentMatches = (recentResult.data || [])
    .filter((entry) => entry.match?.status !== 'cancelado' && new Date(entry.match?.starts_at) <= new Date())
    .sort((a, b) => new Date(b.match.starts_at) - new Date(a.match.starts_at))
    .slice(0, 10)
    .map((entry) => ({
      ...entry.match,
      attendance_status: entry.status
    }));
  return {
    fair_play_avg: Number(user.fair_play_avg),
    fair_play_count: Number(user.fair_play_count || 0),
    attendance_score: attendanceScore,
    games_played: Number(user.games_played || 0),
    strikes_total: Number(user.strikes_total || 0),
    vip_pro: user.games_played >= 20 && attendanceScore >= 4.5,
    badges: badgeResult.data || [],
    strike_history: strikeResult.data || [],
    recent_matches: recentMatches
  };
}

export async function deleteMe(userId, { password, confirmation }) {
  const { data: user, error: fetchError } = await supabase.from('users')
    .select('email,password_hash').eq('id', userId).is('deleted_at', null).maybeSingle();
  throwOnError(fetchError);
  if (!user) throw new AppError('USER_NOT_FOUND', 'Usuário não encontrado.', 404);
  if (password) {
    if (!user.password_hash || !(await bcrypt.compare(password, user.password_hash))) {
      throw new AppError('INVALID_PASSWORD', 'A senha informada está incorreta.', 401);
    }
  } else if (confirmation !== 'EXCLUIR') {
    throw new AppError('DELETE_CONFIRMATION_REQUIRED', 'Digite EXCLUIR para confirmar.', 422);
  }

  const now = new Date().toISOString();
  const { error } = await supabase.from('users').update({
    name: 'Conta excluída',
    email: `excluido+${userId}@invalid.vossobaba`,
    phone: null,
    cpf: null,
    avatar_url: null,
    password_hash: null,
    delete_requested_at: now,
    deleted_at: now
  }).eq('id', userId);
  throwOnError(error);
  return { status: 'deleted' };
}

export async function listNotifications(userId) {
  const { data, error } = await supabase.from('notifications')
    .select('id,title,message,icon,data,is_read,created_at')
    .eq('user_id', userId).order('created_at', { ascending: false }).limit(50);
  throwOnError(error);
  return data || [];
}

export async function markNotificationsRead(userId) {
  const { error } = await supabase.from('notifications').update({ is_read: true })
    .eq('user_id', userId).eq('is_read', false);
  throwOnError(error);
}

export async function markNotificationRead(userId, notificationId) {
  const { data, error } = await supabase.from('notifications').update({ is_read: true })
    .eq('id', notificationId).eq('user_id', userId).select('id').maybeSingle();
  throwOnError(error);
  if (!data) throw new AppError('NOTIFICATION_NOT_FOUND', 'Notificação não encontrada.', 404);
}

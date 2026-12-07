import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import { supabase } from '../config/supabase.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { signToken } from '../utils/jwt.js';
import { sendPasswordReset } from './mailService.js';
import { uploadAvatar } from './storageService.js';

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatar_url: user.avatar_url,
    preferred_position: user.preferred_position,
    profile_complete: user.profile_complete,
    email_verified: user.email_verified,
    theme_preference: user.theme_preference || 'light',
    fair_play_avg: user.fair_play_avg
  };
}

export async function register(data, file) {
  const [emailUser, cpfUser, phoneUser] = await Promise.all([
    supabase.from('users').select('id').ilike('email', data.email).is('deleted_at', null).maybeSingle(),
    supabase.from('users').select('id').eq('cpf', data.cpf).is('deleted_at', null).maybeSingle(),
    supabase.from('users').select('id').eq('phone', data.phone).is('deleted_at', null).maybeSingle()
  ]);

  if (emailUser.data) throw new AppError('EMAIL_IN_USE', 'Este e-mail já está cadastrado.', 409);
  if (cpfUser.data) throw new AppError('CPF_IN_USE', 'Este CPF já está cadastrado.', 409);
  if (phoneUser.data) throw new AppError('PHONE_IN_USE', 'Este telefone já está cadastrado.', 409);

  const passwordHash = await bcrypt.hash(data.password, env.BCRYPT_ROUNDS);

  const temporaryId = crypto.randomUUID();
  const avatarUrl = await uploadAvatar(file, temporaryId);

  const { data: user, error } = await supabase
    .from('users')
    .insert({
      id: temporaryId,
      name: data.name,
      email: data.email,
      phone: data.phone,
      cpf: data.cpf,
      password_hash: passwordHash,
      preferred_position: data.preferred_position,
      avatar_url: avatarUrl,
      terms_accepted_at: new Date().toISOString(),
      profile_complete: true,
      email_verified: false,
      theme_preference: data.theme_preference || 'light'
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') throw new AppError('DUPLICATE_USER', 'Os dados já estão cadastrados.', 409);
    throw error;
  }

  return { token: signToken(user.id), user: publicUser(user) };
}

export async function login(identifier, password) {
  const normalized = identifier.trim();
  const isEmail = normalized.includes('@');
  let query = supabase.from('users').select('*').is('deleted_at', null);
  query = isEmail ? query.ilike('email', normalized) : query.eq('phone', normalized.replace(/\D/g, ''));
  const { data: user, error } = await query.maybeSingle();

  if (error) throw error;
  if (!user || !user.password_hash) {
    throw new AppError('INVALID_CREDENTIALS', 'E-mail/telefone ou senha inválidos.', 401);
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) throw new AppError('INVALID_CREDENTIALS', 'E-mail/telefone ou senha inválidos.', 401);

  return { token: signToken(user.id), user: publicUser(user) };
}

export async function googleLogin(credential) {
  if (!env.GOOGLE_CLIENT_ID) throw new AppError('GOOGLE_NOT_CONFIGURED', 'Login Google não está configurado.', 503);

  const client = new OAuth2Client(env.GOOGLE_CLIENT_ID);
  let ticket;
  try {
    ticket = await client.verifyIdToken({
      idToken: credential,
      audience: env.GOOGLE_CLIENT_ID
    });
  } catch {
    throw new AppError('INVALID_GOOGLE_CREDENTIAL', 'Não foi possível validar o login Google.', 401);
  }
  const payload = ticket.getPayload();

  if (!payload?.email_verified || !payload.email) {
    throw new AppError('GOOGLE_EMAIL_NOT_VERIFIED', 'É necessário usar um e-mail Google verificado.', 401);
  }

  let { data: user } = await supabase
    .from('users')
    .select('*')
    .or(`google_sub.eq.${payload.sub},email.ilike.${payload.email}`)
    .is('deleted_at', null)
    .maybeSingle();

  if (user) {
    if (!user.google_sub) {
      const { data: updated, error } = await supabase
        .from('users')
        .update({ google_sub: payload.sub, email_verified: true })
        .eq('id', user.id)
        .select()
        .single();
      if (error) throw error;
      user = updated;
    }
  } else {
    const { data: created, error } = await supabase
      .from('users')
      .insert({
        name: payload.name || payload.email.split('@')[0],
        email: payload.email.toLowerCase(),
        google_sub: payload.sub,
        avatar_url: payload.picture || null,
        profile_complete: false,
        email_verified: true,
        theme_preference: 'light'
      })
      .select()
      .single();
    if (error) throw error;
    user = created;
  }

  return {
    token: signToken(user.id),
    user: publicUser(user),
    profileComplete: user.profile_complete
  };
}

export async function completeProfile(userId, data, file) {
  const [cpfUser, phoneUser] = await Promise.all([
    supabase.from('users').select('id').eq('cpf', data.cpf).neq('id', userId).is('deleted_at', null).maybeSingle(),
    supabase.from('users').select('id').eq('phone', data.phone).neq('id', userId).is('deleted_at', null).maybeSingle()
  ]);
  if (cpfUser.data) throw new AppError('CPF_IN_USE', 'Este CPF já está cadastrado.', 409);
  if (phoneUser.data) throw new AppError('PHONE_IN_USE', 'Este telefone já está cadastrado.', 409);

  const avatarUrl = await uploadAvatar(file, userId);
  const updates = {
    cpf: data.cpf,
    phone: data.phone,
    preferred_position: data.preferred_position,
    terms_accepted_at: new Date().toISOString(),
    profile_complete: true,
    ...(avatarUrl ? { avatar_url: avatarUrl } : {})
  };
  const { data: user, error } = await supabase
    .from('users')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;

  return { token: signToken(user.id), user: publicUser(user) };
}

export async function checkAvailability({ email, cpf, phone }) {
  const [emailResult, cpfResult, phoneResult] = await Promise.all([
    email
      ? supabase.from('users').select('id').ilike('email', email).is('deleted_at', null).maybeSingle()
      : Promise.resolve({ data: null }),
    cpf
      ? supabase.from('users').select('id').eq('cpf', cpf).is('deleted_at', null).maybeSingle()
      : Promise.resolve({ data: null }),
    phone
      ? supabase.from('users').select('id').eq('phone', phone).is('deleted_at', null).maybeSingle()
      : Promise.resolve({ data: null })
  ]);

  return {
    emailAvailable: !email || !emailResult.data,
    cpfAvailable: !cpf || !cpfResult.data,
    phoneAvailable: !phone || !phoneResult.data
  };
}

export async function forgotPassword(email) {
  const { data: user } = await supabase
    .from('users')
    .select('id,email')
    .ilike('email', email)
    .is('deleted_at', null)
    .maybeSingle();

  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    await supabase.from('password_reset_tokens').insert({
      user_id: user.id,
      token_hash: tokenHash,
      expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString()
    });
    const resetUrl = `${env.APP_PUBLIC_URL || 'http://localhost:5173'}/redefinir-senha/${token}`;
    await sendPasswordReset(user.email, resetUrl);
  }
}

export async function resetPassword(token, password) {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const { data: reset } = await supabase
    .from('password_reset_tokens')
    .select('id,user_id,expires_at,used_at')
    .eq('token_hash', tokenHash)
    .is('used_at', null)
    .maybeSingle();

  if (!reset || new Date(reset.expires_at).getTime() <= Date.now()) {
    throw new AppError('RESET_TOKEN_INVALID', 'O link de redefinição é inválido ou expirou.', 400);
  }

  const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
  const { error: updateError } = await supabase
    .from('users')
    .update({ password_hash: passwordHash })
    .eq('id', reset.user_id);
  if (updateError) throw updateError;

  await supabase
    .from('password_reset_tokens')
    .update({ used_at: new Date().toISOString() })
    .eq('id', reset.id);
}

export async function changePassword(userId, currentPassword, newPassword) {
  const { data: user } = await supabase
    .from('users')
    .select('password_hash')
    .eq('id', userId)
    .is('deleted_at', null)
    .single();

  if (user?.password_hash) {
    if (!currentPassword) throw new AppError('CURRENT_PASSWORD_REQUIRED', 'Informe a senha atual.', 400);
    const valid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!valid) throw new AppError('INVALID_CURRENT_PASSWORD', 'A senha atual está incorreta.', 400);
  }

  const passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_ROUNDS);
  await supabase.from('users').update({ password_hash: passwordHash }).eq('id', userId);
}

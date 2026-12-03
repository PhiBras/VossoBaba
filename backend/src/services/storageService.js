import { randomUUID } from 'crypto';
import { supabase } from '../config/supabase.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export async function uploadAvatar(file, userId) {
  if (!file) return null;

  const extensionByType = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
  };
  const extension = extensionByType[file.mimetype];
  const path = `${userId}/${randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(env.SUPABASE_AVATARS_BUCKET)
    .upload(path, file.buffer, {
      contentType: file.mimetype,
      upsert: false
    });

  if (error) throw new AppError('AVATAR_UPLOAD_FAILED', 'Não foi possível enviar a foto.', 500);

  const { data } = supabase.storage
    .from(env.SUPABASE_AVATARS_BUCKET)
    .getPublicUrl(path);

  return data.publicUrl;
}

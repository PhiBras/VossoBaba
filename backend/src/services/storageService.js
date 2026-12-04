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
  if (!extension) throw new AppError('INVALID_FILE_TYPE', 'Envie uma imagem JPEG, PNG ou WebP.', 422);
  const path = `${userId}/${randomUUID()}.${extension}`;

  const { data: bucket, error: bucketError } = await supabase.storage
    .getBucket(env.SUPABASE_AVATARS_BUCKET);
  if (bucketError) {
    const isMissing = /not found|does not exist/i.test(bucketError.message || '');
    throw new AppError(
      isMissing ? 'AVATAR_BUCKET_NOT_FOUND' : 'AVATAR_BUCKET_CHECK_FAILED',
      isMissing
        ? `O bucket de fotos "${env.SUPABASE_AVATARS_BUCKET}" não foi encontrado. Verifique SUPABASE_AVATARS_BUCKET no backend.`
        : `Não foi possível verificar o bucket de fotos: ${bucketError.message}`,
      503
    );
  }
  if (!bucket) {
    throw new AppError(
      'AVATAR_BUCKET_NOT_FOUND',
      `O bucket de fotos "${env.SUPABASE_AVATARS_BUCKET}" não foi encontrado. Verifique SUPABASE_AVATARS_BUCKET no backend.`,
      503
    );
  }
  if (!bucket.public) {
    throw new AppError(
      'AVATAR_BUCKET_NOT_PUBLIC',
      `O bucket "${env.SUPABASE_AVATARS_BUCKET}" precisa estar configurado como público para exibir as fotos.`,
      503
    );
  }

  const { error } = await supabase.storage
    .from(env.SUPABASE_AVATARS_BUCKET)
    .upload(path, file.buffer, {
      contentType: file.mimetype,
      upsert: false
    });

  if (error) {
    throw new AppError(
      'AVATAR_UPLOAD_FAILED',
      `Não foi possível salvar a foto no Supabase: ${error.message || 'erro de armazenamento'}`,
      502
    );
  }

  const { data } = supabase.storage
    .from(env.SUPABASE_AVATARS_BUCKET)
    .getPublicUrl(path);

  return data.publicUrl;
}

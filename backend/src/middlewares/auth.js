import { supabase } from '../config/supabase.js';
import { AppError } from '../utils/errors.js';
import { verifyToken } from '../utils/jwt.js';

export async function auth(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new AppError('UNAUTHORIZED', 'Faça login para continuar.', 401);
    }

    const payload = verifyToken(token);
    const { data: user, error } = await supabase
      .from('users')
      .select('id,name,email,avatar_url,preferred_position,profile_complete,theme_preference,fair_play_avg,deleted_at')
      .eq('id', payload.sub)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) throw error;
    if (!user) throw new AppError('UNAUTHORIZED', 'Usuário não encontrado ou excluído.', 401);

    req.user = user;
    next();
  } catch (error) {
    if (error instanceof AppError) return next(error);
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next(new AppError('UNAUTHORIZED', 'Sua sessão expirou. Faça login novamente.', 401));
    }
    return next(error);
  }
}

import { supabase } from '../config/supabase.js';
import { verifyToken } from '../utils/jwt.js';

export async function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    req.user = null;
    return next();
  }

  try {
    const payload = verifyToken(token);
    const { data: user } = await supabase
      .from('users')
      .select('id,name,email,avatar_url,preferred_position,profile_complete,deleted_at')
      .eq('id', payload.sub)
      .is('deleted_at', null)
      .maybeSingle();
    req.user = user || null;
  } catch {
    req.user = null;
  }
  return next();
}

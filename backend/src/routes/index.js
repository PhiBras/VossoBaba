import { Router } from 'express';
import { supabase } from '../config/supabase.js';
import { auth } from '../middlewares/auth.js';
import { optionalAuth } from '../middlewares/optionalAuth.js';
import { z } from 'zod';
import { validate } from '../middlewares/validate.js';

export const routes = Router();

routes.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

routes.get('/api/test/supabase', optionalAuth, async (_req, res, next) => {
  try {
    const { count, error } = await supabase
      .from('venues')
      .select('id', { count: 'exact', head: true });

    if (error) throw error;
    res.json({ status: 'ok', venuesCount: count ?? 0 });
  } catch (error) {
    next(error);
  }
});

routes.get('/api/test/auth-protected', auth, (req, res) => {
  res.json({ status: 'ok', userId: req.user.id });
});

const testSchema = z.object({
  body: z.object({ ping: z.string().min(1) }),
  params: z.object({}),
  query: z.object({})
});

routes.post('/api/test/validation', validate(testSchema), (req, res) => {
  res.json({ status: 'ok', ping: req.validated.body.ping });
});

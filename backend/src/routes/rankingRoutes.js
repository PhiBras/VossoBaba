import { Router } from 'express';
import { validate } from '../middlewares/validate.js';
import { getLocalRanking } from '../services/rankingService.js';
import { z } from 'zod';

export const rankingRoutes = Router();

const rankingSchema = z.object({
  body: z.object({}),
  params: z.object({}),
  query: z.object({ scope: z.enum(['local']).default('local') })
});

rankingRoutes.get('/', validate(rankingSchema), async (_req, res, next) => {
  try {
    res.json({ scope: 'local', ranking: await getLocalRanking() });
  } catch (error) {
    next(error);
  }
});

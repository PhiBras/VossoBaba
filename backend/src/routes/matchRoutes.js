import { Router } from 'express';
import { z } from 'zod';
import { auth } from '../middlewares/auth.js';
import { optionalAuth } from '../middlewares/optionalAuth.js';
import { validate } from '../middlewares/validate.js';
import {
  cancelMatchSchema,
  createMatchSchema,
  joinMatchSchema,
  matchIdSchema,
  matchListSchema,
  splitPreviewSchema
} from '../schemas/matchSchemas.js';
import {
  drawTeamsSchema,
  highlightSchema,
  ratingsSchema,
  strikeSchema,
  venueReviewSchema
} from '../schemas/ratingSchemas.js';
import * as matchService from '../services/matchService.js';
import * as teamService from '../services/teamService.js';
import * as ratingService from '../services/ratingService.js';
import { runHousekeeping } from '../services/housekeepingService.js';

export const matchRoutes = Router();

async function runHousekeepingSafely() {
  try {
    await runHousekeeping();
  } catch (error) {
    console.error('Falha na manutenção automática de partidas.', {
      code: error.code || 'HOUSEKEEPING_FAILED'
    });
  }
}

matchRoutes.post('/split-preview', validate(splitPreviewSchema), (req, res) => {
  res.json(matchService.splitCents(
    req.validated.body.total_cost_cents,
    req.validated.body.max_players,
    req.validated.body.goalkeeper_free
  ));
});

matchRoutes.get('/', optionalAuth, validate(matchListSchema), async (req, res, next) => {
  try {
    await runHousekeepingSafely();
    res.json({ matches: await matchService.listMatches(req.validated.query, req.user?.id) });
  } catch (error) {
    next(error);
  }
});

matchRoutes.get('/mine', auth, async (req, res, next) => {
  try {
    await runHousekeepingSafely();
    res.json({ matches: await matchService.listMyMatches(req.user.id) });
  } catch (error) {
    next(error);
  }
});

matchRoutes.get('/:id/teams', validate(matchIdSchema), async (req, res, next) => {
  try {
    res.json(await teamService.getMatchTeams(req.validated.params.id));
  } catch (error) {
    next(error);
  }
});

matchRoutes.post('/:id/draw', auth, validate(drawTeamsSchema), async (req, res, next) => {
  try {
    res.json(await teamService.drawMatchTeams(
      req.validated.params.id,
      req.user.id,
      req.validated.body.seed
    ));
  } catch (error) {
    next(error);
  }
});

matchRoutes.get('/:id/ratings/mine', auth, validate(matchIdSchema), async (req, res, next) => {
  try {
    res.json({ ratings: await ratingService.getRatingsForMatch(req.validated.params.id, req.user.id) });
  } catch (error) {
    next(error);
  }
});

matchRoutes.post('/:id/ratings', auth, validate(ratingsSchema), async (req, res, next) => {
  try {
    res.json(await ratingService.submitRatings(
      req.validated.params.id,
      req.user.id,
      req.validated.body.ratings
    ));
  } catch (error) {
    next(error);
  }
});

matchRoutes.post('/:id/venue-review', auth, validate(venueReviewSchema), async (req, res, next) => {
  try {
    res.json({ review: await ratingService.submitVenueReview(
      req.validated.params.id,
      req.user.id,
      req.validated.body.condition
    ) });
  } catch (error) {
    next(error);
  }
});

matchRoutes.post('/:id/highlights', auth, validate(highlightSchema), async (req, res, next) => {
  try {
    res.json({ highlight: await ratingService.submitHighlight(
      req.validated.params.id,
      req.user.id,
      req.validated.body
    ) });
  } catch (error) {
    next(error);
  }
});

matchRoutes.post('/:id/strikes', auth, validate(strikeSchema), async (req, res, next) => {
  try {
    res.json(await ratingService.recordOrganizerStrike(
      req.validated.params.id,
      req.user.id,
      req.validated.body.user_id
    ));
  } catch (error) {
    next(error);
  }
});

matchRoutes.get('/:id', optionalAuth, validate(matchIdSchema), async (req, res, next) => {
  try {
    res.json({ match: await matchService.getMatch(req.validated.params.id, req.user?.id) });
  } catch (error) {
    next(error);
  }
});

matchRoutes.post('/', auth, validate(createMatchSchema), async (req, res, next) => {
  try {
    res.status(201).json({ match: await matchService.createMatch(req.user.id, req.validated.body) });
  } catch (error) {
    next(error);
  }
});

matchRoutes.post('/:id/join', auth, validate(joinMatchSchema), async (req, res, next) => {
  try {
    const { id } = req.validated.params;
    const result = await matchService.joinMatch(id, req.user.id, req.validated.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

matchRoutes.get('/:id/my-qr', auth, validate(matchIdSchema), async (req, res, next) => {
  try {
    res.json({ checkin: await matchService.getMyCheckin(req.validated.params.id, req.user.id) });
  } catch (error) {
    next(error);
  }
});

matchRoutes.post('/:id/checkin', auth, validate(matchIdSchema.extend({
  body: z.object({
    token: z.string().min(1).optional(),
    match_player_id: z.string().uuid().optional()
  }).refine((body) => Boolean(body.token) !== Boolean(body.match_player_id), {
    message: 'Informe um token ou um jogador para marcar presença.'
  })
})), async (req, res, next) => {
  try {
    res.json(await matchService.checkinPlayer(
      req.validated.params.id,
      req.user.id,
      req.validated.body
    ));
  } catch (error) {
    next(error);
  }
});

matchRoutes.post('/:id/finalize', auth, validate(matchIdSchema), async (req, res, next) => {
  try {
    res.json(await matchService.finalizeMatch(req.validated.params.id, req.user.id));
  } catch (error) {
    next(error);
  }
});

matchRoutes.get('/:id/cash', auth, validate(matchIdSchema), async (req, res, next) => {
  try {
    res.json({ cash: await matchService.getMatchCash(req.validated.params.id, req.user.id) });
  } catch (error) {
    next(error);
  }
});

matchRoutes.post('/:id/leave', auth, validate(matchIdSchema), async (req, res, next) => {
  try {
    res.json(await matchService.leaveMatch(req.validated.params.id, req.user.id));
  } catch (error) {
    next(error);
  }
});

matchRoutes.post('/:id/cancel', auth, validate(cancelMatchSchema), async (req, res, next) => {
  try {
    res.json(await matchService.cancelMatch(
      req.validated.params.id,
      req.user.id,
      req.validated.body.cancelled_reason
    ));
  } catch (error) {
    next(error);
  }
});

import { Router } from 'express';
import { auth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { uploadVenuePhotos } from '../middlewares/venueUpload.js';
import {
  createVenueSchema,
  updateVenueSchema,
  venueIdSchema,
  venueListSchema
} from '../schemas/venueSchemas.js';
import * as venueService from '../services/venueService.js';

export const venueRoutes = Router();

venueRoutes.get('/', validate(venueListSchema), async (req, res, next) => {
  try {
    res.json({ venues: await venueService.listVenues(req.validated.query) });
  } catch (error) {
    next(error);
  }
});

venueRoutes.get('/mine', auth, async (req, res, next) => {
  try {
    res.json({ venues: await venueService.listVenues({}, req.user.id) });
  } catch (error) {
    next(error);
  }
});

venueRoutes.get('/:id', validate(venueIdSchema), async (req, res, next) => {
  try {
    res.json({ venue: await venueService.getVenue(req.validated.params.id) });
  } catch (error) {
    next(error);
  }
});

venueRoutes.post('/', auth, uploadVenuePhotos, validate(createVenueSchema), async (req, res, next) => {
  try {
    const venue = await venueService.createVenue(req.user.id, req.validated.body, req.venuePhotos);
    res.status(201).json({ venue });
  } catch (error) {
    next(error);
  }
});

venueRoutes.patch('/:id', auth, validate(updateVenueSchema), async (req, res, next) => {
  try {
    const venue = await venueService.updateVenue(
      req.validated.params.id,
      req.user.id,
      req.validated.body
    );
    res.json({ venue });
  } catch (error) {
    next(error);
  }
});

venueRoutes.delete('/:id', auth, validate(venueIdSchema), async (req, res, next) => {
  try {
    await venueService.deleteVenue(req.validated.params.id, req.user.id);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

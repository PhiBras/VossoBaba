import { Router } from 'express';
import { auth } from '../middlewares/auth.js';
import { uploadAvatar } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';
import { deleteUserSchema, notificationParamsSchema, updateUserSchema } from '../schemas/userSchemas.js';
import * as userService from '../services/userService.js';

export const userRoutes = Router();

userRoutes.use(auth);

userRoutes.get('/me', async (req, res, next) => {
  try {
    res.json({ user: await userService.getMe(req.user.id) });
  } catch (error) {
    next(error);
  }
});

userRoutes.patch('/me', validate(updateUserSchema), async (req, res, next) => {
  try {
    res.json({ user: await userService.updateMe(req.user.id, req.validated.body) });
  } catch (error) {
    next(error);
  }
});

userRoutes.post('/me/avatar', uploadAvatar.single('avatar'), async (req, res, next) => {
  try {
    res.json(await userService.updateAvatar(req.user.id, req.file));
  } catch (error) {
    next(error);
  }
});

userRoutes.get('/me/stats', async (req, res, next) => {
  try {
    res.json({ stats: await userService.getStats(req.user.id) });
  } catch (error) {
    next(error);
  }
});

userRoutes.delete('/me', validate(deleteUserSchema), async (req, res, next) => {
  try {
    res.json(await userService.deleteMe(req.user.id, req.validated.body));
  } catch (error) {
    next(error);
  }
});

userRoutes.get('/me/notifications', async (req, res, next) => {
  try {
    res.json({ notifications: await userService.listNotifications(req.user.id) });
  } catch (error) {
    next(error);
  }
});

userRoutes.patch('/me/notifications/read-all', async (req, res, next) => {
  try {
    await userService.markNotificationsRead(req.user.id);
    res.json({ status: 'ok' });
  } catch (error) {
    next(error);
  }
});

userRoutes.patch('/me/notifications/:id/read', validate(notificationParamsSchema), async (req, res, next) => {
  try {
    await userService.markNotificationRead(req.user.id, req.validated.params.id);
    res.json({ status: 'ok' });
  } catch (error) {
    next(error);
  }
});

import { Router } from 'express';
import { auth } from '../middlewares/auth.js';
import { authRateLimit } from '../middlewares/authRateLimit.js';
import { validate } from '../middlewares/validate.js';
import { uploadAvatar } from '../middlewares/upload.js';
import {
  registerSchema,
  loginSchema,
  googleSchema,
  completeProfileSchema,
  availabilitySchema,
  forgotSchema,
  resetSchema,
  changePasswordSchema
} from '../schemas/authSchemas.js';
import * as authService from '../services/authService.js';

export const authRoutes = Router();

authRoutes.post('/register', authRateLimit, uploadAvatar.single('avatar'), validate(registerSchema), async (req, res, next) => {
  try {
    const body = req.validated.body;
    res.status(201).json(await authService.register(body, req.file));
  } catch (error) {
    next(error);
  }
});

authRoutes.post('/login', authRateLimit, validate(loginSchema), async (req, res, next) => {
  try {
    const { identifier, password } = req.validated.body;
    res.json(await authService.login(identifier, password));
  } catch (error) {
    next(error);
  }
});

authRoutes.post('/google', authRateLimit, validate(googleSchema), async (req, res, next) => {
  try {
    res.json(await authService.googleLogin(req.validated.body.credential));
  } catch (error) {
    next(error);
  }
});

authRoutes.post('/complete-profile', auth, uploadAvatar.single('avatar'), validate(completeProfileSchema), async (req, res, next) => {
  try {
    res.json(await authService.completeProfile(req.user.id, req.validated.body, req.file));
  } catch (error) {
    next(error);
  }
});

authRoutes.post('/check-availability', authRateLimit, validate(availabilitySchema), async (req, res, next) => {
  try {
    res.json(await authService.checkAvailability(req.validated.body));
  } catch (error) {
    next(error);
  }
});

authRoutes.post('/forgot-password', authRateLimit, validate(forgotSchema), async (req, res, next) => {
  try {
    await authService.forgotPassword(req.validated.body.email);
    res.json({ status: 'ok', message: 'Se o e-mail estiver cadastrado, enviaremos um link de redefinição.' });
  } catch (error) {
    next(error);
  }
});

authRoutes.post('/reset-password', authRateLimit, validate(resetSchema), async (req, res, next) => {
  try {
    await authService.resetPassword(req.validated.body.token, req.validated.body.password);
    res.json({ status: 'ok', message: 'Senha redefinida com sucesso.' });
  } catch (error) {
    next(error);
  }
});

authRoutes.get('/me', auth, (req, res) => {
  res.json({ user: req.user });
});

authRoutes.post('/change-password', auth, authRateLimit, validate(changePasswordSchema), async (req, res, next) => {
  try {
    const { current_password, new_password } = req.validated.body;
    await authService.changePassword(req.user.id, current_password, new_password);
    res.json({ status: 'ok', message: 'Senha alterada com sucesso.' });
  } catch (error) {
    next(error);
  }
});

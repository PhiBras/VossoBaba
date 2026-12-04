import { Router } from 'express';
import { auth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { paymentIdSchema } from '../schemas/paymentSchemas.js';
import * as paymentService from '../services/paymentService.js';

export const paymentRoutes = Router();

paymentRoutes.use(auth);

paymentRoutes.get('/:id', validate(paymentIdSchema), async (req, res, next) => {
  try {
    res.json({ payment: await paymentService.getPayment(req.validated.params.id, req.user.id) });
  } catch (error) {
    next(error);
  }
});

paymentRoutes.post('/:id/simulate-approve', validate(paymentIdSchema), async (req, res, next) => {
  try {
    res.json({ payment: await paymentService.simulateApprove(req.validated.params.id, req.user.id) });
  } catch (error) {
    next(error);
  }
});

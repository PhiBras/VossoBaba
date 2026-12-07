import { z } from 'zod';
import { allPositions } from '../utils/positions.js';

const positionSchema = z.enum(allPositions);

export const updateUserSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(120).optional(),
    preferred_position: positionSchema.optional(),
    skill_level: z.enum(['Iniciante', 'Intermediário', 'Avançado']).optional(),
    pix_key: z.string().trim().max(200).nullable().optional(),
    notifications_enabled: z.boolean().optional(),
    theme_preference: z.enum(['light', 'dark']).optional()
  }).refine((body) => Object.keys(body).length > 0, 'Informe ao menos um campo.'),
  params: z.object({}),
  query: z.object({})
});

export const deleteUserSchema = z.object({
  body: z.object({
    password: z.string().min(1).optional(),
    confirmation: z.literal('EXCLUIR').optional()
  }).refine((body) => Boolean(body.password || body.confirmation), {
    message: 'Informe sua senha ou digite EXCLUIR.'
  }),
  params: z.object({}),
  query: z.object({})
});

export const notificationParamsSchema = z.object({
  body: z.object({}),
  params: z.object({ id: z.string().uuid() }),
  query: z.object({})
});

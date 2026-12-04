import { z } from 'zod';

export const paymentIdSchema = z.object({
  body: z.object({}),
  params: z.object({ id: z.string().uuid() }),
  query: z.object({})
});

export const webhookSchema = z.object({
  body: z.object({
    id: z.union([z.string(), z.number()]).optional(),
    type: z.string().optional(),
    action: z.string().optional(),
    data: z.object({ id: z.union([z.string(), z.number()]) }).optional()
  }),
  params: z.object({}),
  query: z.object({})
});

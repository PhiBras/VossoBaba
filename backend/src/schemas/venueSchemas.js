import { z } from 'zod';

const slotSchema = z.object({
  label: z.string().trim().min(1).max(100),
  weekday: z.coerce.number().int().min(0).max(6).nullable().optional(),
  start_time: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  end_time: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  price_cents: z.coerce.number().int().min(0),
  kind: z.enum(['normal', 'pico', 'ocioso']).default('normal')
});

function parseJsonArray(value) {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

const stringArraySchema = z.preprocess(parseJsonArray, z.array(z.string().trim().min(1)));
const slotsArraySchema = z.preprocess(parseJsonArray, z.array(slotSchema));

export const venueListSchema = z.object({
  body: z.object({}),
  params: z.object({}),
  query: z.object({
    q: z.string().trim().optional(),
    floor_type: z.enum(['sintético', 'parquet', 'areia']).optional(),
    category: z.enum(['pago', 'cedido']).optional(),
    amenities: z.string().optional()
  })
});

export const venueIdSchema = z.object({
  body: z.object({}),
  params: z.object({ id: z.string().uuid() }),
  query: z.object({})
});

const venueFields = z.object({
  name: z.string().trim().min(2).max(120),
  neighborhood: z.string().trim().min(2).max(120),
  address: z.string().trim().min(3).max(240),
  city: z.string().trim().min(2).max(120).default('Salvador'),
  phone: z.string().trim().max(30).nullable().optional(),
  floor_type: z.enum(['sintético', 'parquet', 'areia']),
  category: z.enum(['pago', 'cedido']),
  description: z.string().trim().max(2000).nullable().optional(),
  amenities: stringArraySchema.default([]),
  maps_url: z.preprocess((value) => value === '' ? null : value, z.string().url().nullable().optional()),
  slots: slotsArraySchema.optional()
});

export const createVenueSchema = z.object({
  body: venueFields.superRefine((value, context) => {
    if (value.category === 'pago' && (!value.slots || value.slots.length === 0)) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['slots'], message: 'Informe ao menos um horário para local pago.' });
    }
    if (value.category === 'cedido' && value.slots?.some((slot) => slot.price_cents !== 0)) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['slots'], message: 'Horários de locais cedidos devem ser gratuitos.' });
    }
  }),
  params: z.object({}),
  query: z.object({})
});

export const updateVenueSchema = z.object({
  body: venueFields.partial().extend({
    is_active: z.preprocess((value) => value === 'true' ? true : value === 'false' ? false : value, z.boolean().optional())
  }).refine((value) => Object.keys(value).length > 0, 'Informe ao menos um campo para atualizar.'),
  params: z.object({ id: z.string().uuid() }),
  query: z.object({})
});

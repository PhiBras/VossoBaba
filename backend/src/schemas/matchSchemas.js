import { z } from 'zod';
import { allPositions, positionsByModality } from '../utils/positions.js';

const positionSchema = z.enum(allPositions);
const modalitySchema = z.enum(['futsal', 'society', 'campo']);
const privacySchema = z.enum([
  'aberto',
  'nota_minima',
  'misto_feminino',
  'somente_feminino',
  'convidados',
  'regras_proprias'
]);
const futureDateTime = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/, 'Informe uma data válida com ano de quatro dígitos.')
  .datetime({ offset: true })
  .refine((value) => new Date(value).getTime() > Date.now(), 'A partida precisa começar no futuro.')
  .refine((value) => {
    const limit = new Date();
    limit.setFullYear(limit.getFullYear() + 1);
    return new Date(value).getTime() <= limit.getTime();
  }, 'A partida deve começar em até um ano.');

export const splitPreviewSchema = z.object({
  body: z.object({
    total_cost_cents: z.coerce.number().int().min(0),
    max_players: z.coerce.number().int().min(2).max(30),
    goalkeeper_free: z.boolean().default(false)
  }),
  params: z.object({}),
  query: z.object({})
});

export const matchListSchema = z.object({
  body: z.object({}),
  params: z.object({}),
  query: z.object({
    q: z.string().trim().optional(),
    level: z.enum(['Iniciante', 'Intermediário', 'Avançado']).optional(),
    privacy: privacySchema.optional(),
    venue_id: z.string().uuid().optional()
  })
});

export const matchIdSchema = z.object({
  body: z.object({}),
  params: z.object({ id: z.string().uuid() }),
  query: z.object({})
});

export const createMatchSchema = z.object({
  body: z.object({
    venue_id: z.string().uuid().nullable().optional(),
    slot_id: z.string().uuid().nullable().optional(),
    title: z.string().trim().min(3).max(120),
    starts_at: futureDateTime,
    ends_at: z.string().datetime({ offset: true }).optional(),
    level: z.enum(['Iniciante', 'Intermediário', 'Avançado']),
    modality: modalitySchema.default('society'),
    max_players: z.coerce.number().int().min(2).max(30),
    total_cost_cents: z.coerce.number().int().min(0),
    goalkeeper_free: z.boolean().default(false),
    needed_positions: z.record(z.string(), z.coerce.number().int().min(0)).default({}),
    privacy: privacySchema.default('aberto'),
    min_fair_play: z.coerce.number().min(0).max(5).default(4.5),
    custom_rules: z.string().trim().max(500).optional(),
    is_recurring: z.boolean().default(false)
  }).superRefine((body, context) => {
    if (body.slot_id && !body.venue_id) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['venue_id'], message: 'Informe o local para selecionar um horário.' });
    }
    const modalityPositions = positionsByModality[body.modality];
    for (const [position, count] of Object.entries(body.needed_positions)) {
      if (!allPositions.includes(position) || (!modalityPositions.includes(position) && !['Meia-Atacante', 'Zagueiro / Fixo', 'Atacante / Pivô'].includes(position))) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ['needed_positions', position], message: 'Posição incompatível com a modalidade.' });
      }
      if (count < 0) context.addIssue({ code: z.ZodIssueCode.custom, path: ['needed_positions', position], message: 'A quantidade não pode ser negativa.' });
    }
    if (Object.values(body.needed_positions).reduce((sum, count) => sum + count, 0) > body.max_players) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['needed_positions'], message: 'As vagas por posição excedem o total de jogadores.' });
    }
    if (body.privacy === 'regras_proprias' && !body.custom_rules?.trim()) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['custom_rules'], message: 'Informe as regras próprias da partida.' });
    }
    if (body.ends_at && new Date(body.ends_at) <= new Date(body.starts_at)) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['ends_at'], message: 'O fim deve ser depois do início.' });
    }
  }),
  params: z.object({}),
  query: z.object({})
});

export const joinMatchSchema = z.object({
  body: z.object({
    position: z.union([positionSchema, z.literal('Qualquer posição')]),
    invite_code: z.string().trim().transform((value) => value.toUpperCase()).optional(),
    accepted_custom_rules: z.boolean().default(false)
  }),
  params: z.object({ id: z.string().uuid() }),
  query: z.object({})
});

export const cancelMatchSchema = z.object({
  body: z.object({ cancelled_reason: z.string().trim().max(500).optional() }),
  params: z.object({ id: z.string().uuid() }),
  query: z.object({})
});

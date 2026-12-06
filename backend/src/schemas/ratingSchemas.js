import { z } from 'zod';

const uuid = z.string().uuid();
const emptyRequest = {
  params: z.object({ id: uuid }),
  query: z.object({})
};

export const drawTeamsSchema = z.object({
  ...emptyRequest,
  body: z.object({ seed: z.string().trim().min(1).max(120).optional() })
});

export const ratingsSchema = z.object({
  ...emptyRequest,
  body: z.object({
    ratings: z.array(z.object({
      rated_user_id: uuid,
      stars: z.coerce.number().int().min(1).max(5),
      tags: z.array(z.string().trim().min(1).max(40)).max(10).default([])
    })).min(1).max(30).superRefine((ratings, context) => {
      if (new Set(ratings.map((rating) => rating.rated_user_id)).size !== ratings.length) {
        context.addIssue({ code: z.ZodIssueCode.custom, message: 'Cada jogador pode ser avaliado uma única vez por envio.' });
      }
    })
  })
});

export const venueReviewSchema = z.object({
  ...emptyRequest,
  body: z.object({
    condition: z.enum(['perfeita', 'grama_desgastada', 'iluminacao_fraca'])
  })
});

export const highlightSchema = z.object({
  ...emptyRequest,
  body: z.object({
    category: z.enum(['craque', 'artilheiro', 'garcom', 'paredao']),
    nominee_id: uuid
  })
});

export const strikeSchema = z.object({
  ...emptyRequest,
  body: z.object({ user_id: uuid })
});

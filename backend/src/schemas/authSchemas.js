import { z } from 'zod';
import { normalizeCpf, isValidCpf } from '../utils/cpf.js';

const positionSchema = z.enum([
  'Meia-Atacante',
  'Goleiro',
  'Zagueiro / Fixo',
  'Atacante / Pivô'
]);

export const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().transform((value) => value.toLowerCase()),
    phone: z.string().trim().regex(/^\d{10,11}$/),
    password: z.string().min(8).regex(/[A-Za-z]/).regex(/\d/),
    cpf: z.string().transform(normalizeCpf).refine(isValidCpf, 'CPF inválido'),
    preferred_position: positionSchema,
    terms_accepted: z.union([z.literal(true), z.literal('true')]).transform(() => true)
  }),
  params: z.object({}),
  query: z.object({})
});

export const loginSchema = z.object({
  body: z.object({
    identifier: z.string().trim().min(3),
    password: z.string().min(1)
  }),
  params: z.object({}),
  query: z.object({})
});

export const googleSchema = z.object({
  body: z.object({ credential: z.string().min(10) }),
  params: z.object({}),
  query: z.object({})
});

export const completeProfileSchema = z.object({
  body: z.object({
    cpf: z.string().transform(normalizeCpf).refine(isValidCpf, 'CPF inválido'),
    phone: z.string().trim().regex(/^\d{10,11}$/),
    preferred_position: positionSchema,
    terms_accepted: z.union([z.literal(true), z.literal('true')]).transform(() => true)
  }),
  params: z.object({}),
  query: z.object({})
});

export const availabilitySchema = z.object({
  body: z.object({
    email: z.string().trim().email().optional(),
    cpf: z.string().transform(normalizeCpf).optional(),
    phone: z.string().trim().optional()
  }).refine((value) => value.email || value.cpf || value.phone, 'Informe um dado'),
  params: z.object({}),
  query: z.object({})
});

export const forgotSchema = z.object({
  body: z.object({ email: z.string().trim().email() }),
  params: z.object({}),
  query: z.object({})
});

export const resetSchema = z.object({
  body: z.object({
    token: z.string().min(20),
    password: z.string().min(8).regex(/[A-Za-z]/).regex(/\d/)
  }),
  params: z.object({}),
  query: z.object({})
});

export const changePasswordSchema = z.object({
  body: z.object({
    current_password: z.string().optional(),
    new_password: z.string().min(8).regex(/[A-Za-z]/).regex(/\d/)
  }),
  params: z.object({}),
  query: z.object({})
});

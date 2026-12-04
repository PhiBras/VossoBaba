import 'dotenv/config';
import { z } from 'zod';

const booleanSchema = z.enum(['true', 'false']).transform((value) => value === 'true');
const integerSchema = z.coerce.number().int().positive();

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3333),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  APP_PUBLIC_URL: z.string().url().optional(),
  API_PUBLIC_URL: z.string().url().optional(),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  SUPABASE_AVATARS_BUCKET: z.string().default('avatars'),
  SUPABASE_VENUES_BUCKET: z.string().default('venues'),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('7d'),
  BCRYPT_ROUNDS: integerSchema.default(10),
  GOOGLE_CLIENT_ID: z.string().optional(),
  MP_ACCESS_TOKEN: z.string().optional(),
  MP_PUBLIC_KEY: z.string().optional(),
  MP_WEBHOOK_SECRET: z.string().optional(),
  MP_TEST_PAYER_EMAIL: z.string().email().optional().or(z.literal('')),
  PAYMENTS_MODE: z.enum(['sandbox', 'production']).default('sandbox'),
  DEMO_MODE: booleanSchema.default('false'),
  SANDBOX_TOOLS: booleanSchema.default('false'),
  CONFIRM_THRESHOLD_PCT: integerSchema.default(80),
  CONFIRM_DEADLINE_HOURS: integerSchema.default(2),
  CHECKIN_OPENS_MINUTES_BEFORE: integerSchema.default(60),
  CHECKIN_CLOSES_MINUTES_BEFORE: integerSchema.default(10),
  PIX_EXPIRATION_MINUTES: integerSchema.default(30),
  WAITLIST_PAYMENT_MINUTES: integerSchema.default(15),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().optional()
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('Configuração inválida:', parsed.error.flatten().fieldErrors);
  throw new Error('Variáveis de ambiente obrigatórias ausentes ou inválidas.');
}

export const env = parsed.data;

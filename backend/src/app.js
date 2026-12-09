import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { routes } from './routes/index.js';
import { authRoutes } from './routes/authRoutes.js';
import { venueRoutes } from './routes/venueRoutes.js';
import { matchRoutes } from './routes/matchRoutes.js';
import { userRoutes } from './routes/userRoutes.js';
import { paymentRoutes } from './routes/paymentRoutes.js';
import { webhookRoutes } from './routes/webhookRoutes.js';
import { rankingRoutes } from './routes/rankingRoutes.js';
import { globalRateLimit } from './middlewares/rateLimit.js';
import { errorHandler, notFound } from './middlewares/errorHandler.js';

export const app = express();

app.set('trust proxy', 1);
app.use(helmet());

const allowedOrigins = new Set(
  env.FRONTEND_URL.split(',').map((origin) => origin.trim().replace(/\/+$/, '')).filter(Boolean)
);
if (env.NODE_ENV !== 'production') {
  allowedOrigins.add('http://localhost:5173');
  allowedOrigins.add('http://127.0.0.1:5173');
}

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error('Origin não autorizada pelo CORS.'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Authorization', 'Content-Type', 'X-Idempotency-Key']
}));

app.use(express.json({
  limit: '1mb',
  verify(req, _res, buffer) {
    if (req.originalUrl.startsWith('/api/webhooks/')) req.rawBody = Buffer.from(buffer);
  }
}));
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(globalRateLimit);
app.use('/api/auth', authRoutes);
app.use('/api/venues', venueRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/users', userRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/rankings', rankingRoutes);
app.use(routes);
app.use(notFound);
app.use(errorHandler);

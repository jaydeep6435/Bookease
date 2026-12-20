import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { AppError } from './utils/AppError.js';
import { errorMiddleware } from './middleware/errorMiddleware.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import authRoutes from './routes/authRoutes.js';
import scheduleRoutes from './routes/scheduleRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';
import userRoutes from './routes/userRoutes.js';

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.CORS_ORIGINS.includes(origin)) {
        return callback(null, true);
      }

      return callback(
        new AppError('Origin is not allowed by the CORS policy.', 403),
      );
    },
    methods: ['GET', 'HEAD', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Authorization', 'Content-Type'],
    maxAge: 600,
  }),
);
app.use(express.json({ limit: '100kb' }));
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/services', serviceRoutes);
app.use('/api/v1/schedules', scheduleRoutes);
app.use('/api/v1/appointments', appointmentRoutes);
app.use((req, res, next) => next(new AppError('Route was not found.', 404)));
app.use(errorMiddleware);

export default app;

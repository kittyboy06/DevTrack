import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import organizationsRouter from './routes/organizations.js';
import projectsRouter from './routes/projects.js';
import tasksRouter from './routes/tasks.js';
import dashboardRouter from './routes/dashboard.js';
import activityRouter from './routes/activity.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

/**
 * Builds and configures the Express application instance cleanly so tests
 * can import it without binding a network port.
 */
export function createApp(config) {
  const app = express();
  app.locals.config = config;

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || config.clientOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
      },
      credentials: false
    })
  );

  app.use(express.json({ limit: '100kb' }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 50,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => config.nodeEnv === 'test',
    message: { error: { message: 'Too many authentication attempts. Try again later.' } }
  });

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => config.nodeEnv === 'test',
    message: { error: { message: 'Too many API requests. Try again later.' } }
  });

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authLimiter, authRouter);
  app.use('/api/organizations', apiLimiter, organizationsRouter);
  app.use('/api/projects', apiLimiter, projectsRouter);
  app.use('/api/tasks', apiLimiter, tasksRouter);
  app.use('/api/dashboard', apiLimiter, dashboardRouter);
  app.use('/api/activity', apiLimiter, activityRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

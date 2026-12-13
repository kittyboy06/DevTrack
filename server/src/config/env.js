import dotenv from 'dotenv';

dotenv.config();

/**
 * Loads and normalizes runtime configuration from environment variables.
 * Never logs or exposes secret values.
 */
export function loadConfig() {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const port = Number(process.env.PORT) || 5000;
  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/devtrack';
  const jwtSecret = process.env.JWT_SECRET || (nodeEnv === 'test' ? 'test-only-jwt-secret' : '');
  const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '7d';
  const rawOrigins = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  const clientOrigins = rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    nodeEnv,
    port,
    mongoUri,
    jwtSecret,
    jwtExpiresIn,
    clientOrigins
  };
}

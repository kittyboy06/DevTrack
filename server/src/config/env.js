import dotenv from 'dotenv';

dotenv.config();

/**
 * Loads and normalizes runtime configuration from environment variables.
 * Fails fast outside test mode if JWT_SECRET is missing so jwt.verify/sign
 * can never run with an empty secret.
 */
export function loadConfig() {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const port = Number(process.env.PORT) || 5000;
  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/devtrack';
  const jwtSecret = process.env.JWT_SECRET || (nodeEnv === 'test' ? 'test-only-jwt-secret' : '');

  if (nodeEnv !== 'test' && !jwtSecret) {
    throw new Error('JWT_SECRET environment variable is required outside test mode.');
  }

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

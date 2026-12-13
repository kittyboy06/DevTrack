import { loadConfig } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { createApp } from './app.js';

async function startServer() {
  const config = loadConfig();

  if (!config.jwtSecret) {
    console.error('Startup failed: JWT_SECRET environment variable is required.');
    process.exit(1);
  }

  try {
    await connectDatabase(config.mongoUri);
    console.log('Connected to MongoDB.');
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  }

  const app = createApp(config);
  const server = app.listen(config.port, () => {
    console.log(`DevTrack API listening on http://localhost:${config.port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer();

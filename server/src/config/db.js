import dns from 'node:dns';
import mongoose from 'mongoose';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting'
};

/**
 * Connects Mongoose to MongoDB with short server-selection timeout so startup
 * errors surface promptly without leaking connection credentials.
 * Falls back to public DNS resolvers when Windows/local stub DNS refuses SRV lookups.
 */
export async function connectDatabase(mongoUri) {
  if (!mongoUri) {
    throw new Error('MONGODB_URI is required to connect to MongoDB.');
  }

  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000
    });
  } catch (err) {
    const isSrvLookupFailure =
      mongoUri.startsWith('mongodb+srv://') &&
      typeof err?.message === 'string' &&
      err.message.includes('querySrv');

    if (!isSrvLookupFailure) {
      throw err;
    }

    dns.setServers(['8.8.8.8', '1.1.1.1']);
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000
    });
  }
}

/**
 * Returns the current Mongoose connection status label for health checks.
 */
export function getDatabaseStatus() {
  return READY_STATE_LABELS[mongoose.connection.readyState] || 'unknown';
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

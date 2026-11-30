const mongoose = require('mongoose');

let isConnecting = false;
let retryCount = 0;
const MAX_RETRIES = 10;
const BASE_RETRY_DELAY_MS = 2000;
let retryTimer = null;

let clientResolve;
const clientPromiseInstance = new Promise((resolve) => {
  clientResolve = resolve;
});

let inFlightConnectPromise = null;

/**
 * Returns a Promise that resolves to the underlying MongoClient once connected.
 * Used by session stores (e.g. connect-mongo) to share Mongoose's connection pool.
 */
const getClientPromise = () => {
  if (mongoose.connection.readyState === 1 && mongoose.connection.getClient) {
    try {
      return Promise.resolve(mongoose.connection.getClient());
    } catch {}
  }
  return clientPromiseInstance;
};

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (inFlightConnectPromise) {
    return inFlightConnectPromise;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI is not defined in environment variables. Refusing silent fallback to local database.');
    return null;
  }

  const dbName = process.env.MONGODB_DB_NAME || 'bostrobilash';
  const serverSelectionTimeoutMS = parseInt(process.env.MONGODB_SERVER_SELECTION_TIMEOUT_MS, 10) || 10000;
  const connectTimeoutMS = parseInt(process.env.MONGODB_CONNECT_TIMEOUT_MS, 10) || 5000;
  const maxPoolSize = parseInt(process.env.MONGODB_MAX_POOL_SIZE, 10) || 3;
  const isProd = process.env.NODE_ENV === 'production';

  inFlightConnectPromise = (async () => {
    try {
      if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }

      const startTime = Date.now();
      console.log(`[DB] Initiating MongoDB connection to '${dbName}' (PID ${process.pid})...`);

      await mongoose.connect(uri, {
        dbName,
        family: 4, // Force IPv4 to prevent IPv6 DNS stalls on shared hosting
        serverSelectionTimeoutMS,
        connectTimeoutMS,
        socketTimeoutMS: 10000,
        maxPoolSize,
        minPoolSize: 0,
        maxConnecting: 1,
        bufferCommands: false,
        autoIndex: !isProd,
        autoCreate: !isProd
      });

      const durationMs = Date.now() - startTime;
      console.log(`[DB] MongoDB connected successfully in ${durationMs}ms`);

      retryCount = 0;

      if (clientResolve && mongoose.connection.getClient) {
        try {
          clientResolve(mongoose.connection.getClient());
          clientResolve = null;
        } catch {}
      }

      return mongoose.connection;
    } catch (error) {
      retryCount++;
      console.error(`[DB] MongoDB connection error (attempt ${retryCount}):`, error.message);

      // Schedule controlled background retry with backoff up to 16s
      if (retryCount <= MAX_RETRIES) {
        const delay = Math.min(BASE_RETRY_DELAY_MS * Math.pow(1.5, retryCount - 1), 16000);
        console.log(`[DB] Scheduling MongoDB reconnect attempt in ${Math.round(delay)}ms...`);
        retryTimer = setTimeout(() => {
          connectDB().catch(() => {});
        }, delay);
      } else {
        console.error(`[DB] Exceeded maximum connection retry attempts (${MAX_RETRIES}).`);
      }
      throw error;
    } finally {
      inFlightConnectPromise = null;
    }
  })();

  return inFlightConnectPromise;
};

/**
 * Ensures MongoDB is connected for incoming HTTP requests.
 * Concurrently awaiting requests share the same in-flight connection attempt.
 * Times out after timeoutMs to respect shared-hosting request limits.
 */
const ensureDatabaseConnected = async (timeoutMs = 8000) => {
  if (mongoose.connection.readyState === 1) {
    return true;
  }

  try {
    const connectPromise = connectDB();
    if (!connectPromise) {
      return false;
    }

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Database connection wait timeout')), timeoutMs)
    );

    await Promise.race([connectPromise, timeoutPromise]);
    return mongoose.connection.readyState === 1;
  } catch (err) {
    console.warn(`[DB] ensureDatabaseConnected notice: ${err.message}`);
    return false;
  }
};

mongoose.connection.on('connected', () => {
  console.log('MongoDB connected successfully');
  if (clientResolve && mongoose.connection.getClient) {
    try {
      clientResolve(mongoose.connection.getClient());
      clientResolve = null;
    } catch {}
  }
});

mongoose.connection.on('error', (err) => {
  console.error('MongoDB runtime error:', err.message);
});

mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB disconnected');
  if (!isConnecting && !retryTimer) {
    retryCount = 0;
    connectDB().catch(() => {});
  }
});

const disconnectDB = async () => {
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('MongoDB disconnected through graceful shutdown');
  }
};

module.exports = {
  connectDB,
  disconnectDB,
  getClientPromise,
  ensureDatabaseConnected,
  mongoose
};

const path = require('path');
const fs = require('fs');

// Environment file resolution: support .env.production when present
const envProductionPath = path.join(__dirname, '.env.production');
const envDefaultPath = path.join(__dirname, '.env');
const envPath = (process.env.NODE_ENV === 'production' && fs.existsSync(envProductionPath))
  ? envProductionPath
  : envDefaultPath;

require('dotenv').config({ path: envPath });

const http = require('http');
const app = require('./src/app');
const { connectDB, disconnectDB } = require('./src/config/database');
const { initDatabase } = require('./src/config/initDatabase');

const PORT = process.env.PORT || 3002;
const server = http.createServer(app);

// Global process exception guards to prevent unhandled rejections from crashing shared workers
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Promise Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception thrown:', err);
});

let startPromise = null;

const startServer = () => {
  if (startPromise) {
    return startPromise;
  }

  startPromise = new Promise((resolve, reject) => {
    // 1. Immediately bind HTTP server so LiteSpeed & Phusion Passenger detect the worker as healthy
    server.listen(PORT, () => {
      console.log(`Bostrobilash server listening on port ${PORT} [NODE_ENV=${process.env.NODE_ENV || 'development'}]`);
      resolve(server);

      // 2. Asynchronously initiate MongoDB connectivity in the background without blocking the listener
      connectDB()
        .then(async (conn) => {
          if (conn) {
            // 3. Post-connection non-blocking database initialization
            await initDatabase().catch((e) => {
              console.warn('initDatabase notice:', e.message);
            });
          }
        })
        .catch((err) => {
          console.warn('Initial MongoDB connect notice:', err.message);
        });
    });

    server.on('error', (err) => {
      console.error('Server listen error:', err.message);
      startPromise = null;
      reject(err);
    });
  });

  return startPromise;
};

const handleShutdown = async (signal) => {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    try {
      await disconnectDB();
      console.log('Server and database connections closed cleanly');
      process.exit(0);
    } catch (err) {
      console.error('Error during shutdown:', err.message);
      process.exit(1);
    }
  });
};

process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Fatal startup error:', err);
  });
}

module.exports = { server, startServer };

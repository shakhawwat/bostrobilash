const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo').MongoStore || require('connect-mongo');
const { getClientPromise, ensureDatabaseConnected } = require('./config/database');

const apiRoutes = require('./routes');

const app = express();

const allowedOrigins = (process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());
const isProduction = process.env.NODE_ENV === 'production';

// Trust proxy for cPanel / reverse proxy setups (1 = first proxy hop, e.g. Passenger/Nginx/Apache)
app.set('trust proxy', 1);

// Configure Helmet with crossOriginResourcePolicy: cross-origin so public images load on storefront
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);
app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Dynamic API caching control: prevent stale / shared caching of API endpoints
const apiNoCacheMiddleware = (req, res, next) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('X-LiteSpeed-Cache-Control', 'no-cache');
  next();
};

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.indexOf(origin) !== -1 || allowedOrigins.includes('*')) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'x-csrf-token']
  })
);

// MongoDB-backed session configuration
const mongoUrl = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/bostrobilash';
const dbName = process.env.MONGODB_DB_NAME || 'bostrobilash';
const sessionTtlHours = parseInt(process.env.SESSION_TTL_HOURS, 10) || 8;
const cookieName = process.env.SESSION_COOKIE_NAME || 'bb_admin_session';
const cookieDomain = process.env.SESSION_COOKIE_DOMAIN || undefined;
const cookieSameSite = process.env.SESSION_COOKIE_SAMESITE || (isProduction ? 'lax' : 'lax');

app.use(
  session({
    name: cookieName,
    secret: process.env.SESSION_SECRET || 'bostrobilash_dev_secret_fallback_2026',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      clientPromise: getClientPromise(),
      dbName,
      collectionName: 'admin_sessions',
      ttl: sessionTtlHours * 3600
    }),
    cookie: {
      httpOnly: true,
      secure: isProduction,
      sameSite: cookieSameSite,
      ...(cookieDomain ? { domain: cookieDomain } : {}),
      maxAge: sessionTtlHours * 3600 * 1000
    }
  })
);

// Lightweight root endpoint
app.get('/', apiNoCacheMiddleware, (req, res) => {
  res.status(200).json({
    status: 'ok',
    application: 'Bostrobilash API',
    version: '1.0'
  });
});

// Health check endpoint - reports HTTP app status (never caches)
app.get('/api/health', apiNoCacheMiddleware, (req, res) => {
  res.status(200).json({
    status: 'ok',
    application: 'Bostrobilash'
  });
});

// Readiness check endpoint - awaits bounded DB connection if currently initializing
app.get('/api/ready', apiNoCacheMiddleware, async (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    await ensureDatabaseConnected(5000);
  }

  const isConnected = mongoose.connection.readyState === 1;

  if (isConnected) {
    return res.status(200).json({
      status: 'ok',
      database: {
        connected: true,
        status: 'connected'
      }
    });
  }

  const states = {
    0: 'disconnected',
    2: 'connecting',
    3: 'disconnecting'
  };

  res.setHeader('Retry-After', '3');
  return res.status(503).json({
    status: 'unavailable',
    database: {
      connected: false,
      status: states[mongoose.connection.readyState] || 'disconnected'
    }
  });
});

// Static public assets with cross-origin permission
const staticOptions = {
  setHeaders: (res) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
};

// Serve static uploads
app.use('/uploads', express.static(path.join(__dirname, '../uploads'), staticOptions));

// Serve static brand assets
const backendBrandDir = path.resolve(__dirname, '../public/brand');
const frontendBrandDir = path.resolve(__dirname, '../../frontend/public/brand');
if (fs.existsSync(backendBrandDir)) {
  app.use('/brand', express.static(backendBrandDir, staticOptions));
}
if (fs.existsSync(frontendBrandDir)) {
  app.use('/brand', express.static(frontendBrandDir, staticOptions));
}

// Database readiness guard for data-dependent API endpoints
const dbReadinessGuard = async (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    // Attempt request-aware connection with bounded 8s deadline
    const connected = await ensureDatabaseConnected(8000);
    if (!connected || mongoose.connection.readyState !== 1) {
      res.setHeader('Retry-After', '3');
      return res.status(503).json({
        success: false,
        status: 'unavailable',
        message: 'Database connection is initializing or temporarily unavailable. Please retry in a moment.'
      });
    }
  }
  next();
};

// Mount Public & Admin REST APIs v1 protected by DB readiness guard and dynamic anti-caching
app.use('/api/v1', apiNoCacheMiddleware, dbReadinessGuard, apiRoutes);

// 404 handler
app.use((req, res, next) => {
  res.status(404).json({
    status: 'error',
    message: 'Endpoint not found'
  });
});

// Centralized error handler
app.use((err, req, res, next) => {
  const statusCode = err.status || err.statusCode || 500;
  const response = {
    status: 'error',
    message: err.message || 'Internal Server Error'
  };

  if (process.env.NODE_ENV !== 'production' && err.stack) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
});

module.exports = app;


const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');

const { env } = require('./config/env');
const { connectDatabase } = require('./config/database');

const notFoundHandler = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const { sendSuccess } = require('./utils/apiResponse');
const v1Routes = require('./routes');

const app = express();

app.disable('x-powered-by');

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const corsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true);

    if (env.nodeEnv !== 'production') {
      if (
        origin.startsWith('http://localhost:') ||
        origin.startsWith('http://127.0.0.1:') ||
        origin.startsWith('http://10.0.2.2:')
      ) {
        return callback(null, true);
      }
    }

    if (
      env.frontendWebUrls.length === 0 &&
      env.nodeEnv !== 'production'
    ) {
      return callback(null, true);
    }

    if (env.frontendWebUrls.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error('Origin not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Tenant-Slug',
  ],
};

app.use(cors(corsOptions));

const apiLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.nodeEnv === 'test',
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests, please try again later.',
    },
  },
});

app.use('/api', apiLimiter);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

app.use('/uploads', express.static(path.resolve(__dirname, 'uploads')));

// Root endpoint: must respond without MongoDB.
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'RentEasy API is running',
    environment: env.nodeEnv,
  });
});

// Handle favicon requests without database access.
app.get('/favicon.ico', (req, res) => {
  res.status(204).end();
});

// Liveness health check: no MongoDB dependency.
app.get('/api/v1/health', (req, res) => {
  return sendSuccess(res, {
    message: 'RentEasy API is healthy',
    data: {
      status: 'ok',
      environment: env.nodeEnv,
      timestamp: new Date().toISOString(),
    },
  });
});

// Database health check.
app.get('/api/v1/health/db', async (req, res, next) => {
  try {
    await connectDatabase();

    return res.status(200).json({
      success: true,
      message: 'MongoDB connection is healthy',
    });
  } catch (error) {
    next(error);
  }
});

// Connect to MongoDB before processing business APIs.
// The connection promise is cached to support serverless instances.
app.use('/api/v1', async (req, res, next) => {
  try {
    await connectDatabase();
    next();
  } catch (error) {
    next(error);
  }
});

// Existing RentEasy API routes.
app.use('/api/v1', v1Routes);

app.use(notFoundHandler);
app.use(errorHandler);

// IMPORTANT: Export the actual Express application.
module.exports = app;

const express = require('express');
const dotenv = require('dotenv');
const pino = require('pino');

dotenv.config();

const db = require('../models');
const { HealthCheck } = db;

const app = express();
const logger = pino({ level: process.env.LOG_LEVEL || 'info', base: null });
const StatsD = require("node-statsd");

// Initialize StatsD client — CloudWatch agent listens on port 8125
let metricsClient = null;

if (process.env.NODE_ENV !== 'test') {
  const StatsD = require('node-statsd');
  metricsClient = new StatsD({ host: 'localhost', port: 8125 });
  logger.info('Metrics client initialized');
} else {
  // Provide a no-op mock with the same API
  metricsClient = {
    increment: () => {},
    timing: () => {}
  };
  logger.info('Metrics client mocked for tests');
}

// -----------------------------
// 1️⃣ Disable cache headers
// -----------------------------
const setNoCache = (res) => {
  res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('X-Content-Type-Options', 'nosniff');
};

// -----------------------------
// 2️⃣ Handle only JSON types globally
// -----------------------------
app.use((req, res, next) => {
  // Skip JSON enforcement for file uploads
  if (req.is('multipart/form-data')) {
    return next();
  }

  // Enforce JSON only for certain methods
  if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
    const contentType = req.headers['content-type'];
    if (!contentType || !contentType.includes('application/json')) {
      return res.status(415).json({ message: 'Content-Type must be application/json' });
    }
  }
  next();
});

// -----------------------------
// 3️⃣ Parse JSON normally
// -----------------------------
app.use(express.json({ limit: '10mb' }));

// -----------------------------
// 4️⃣ Handle malformed JSON
// -----------------------------
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({ message: 'Malformed JSON' });
  }
  next(err);
});

// Middleware to record metrics for every API request
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;

    // Normalize path name (avoid slashes in metric names)
    const path = req.path.replace(/\//g, "_") || "root";

    // Count number of API calls per endpoint
    metricsClient.increment(`api.${req.method}.${path}.count`);

    // Record latency for each API
    metricsClient.timing(`api.${req.method}.${path}.latency`, duration);

    // Optional: log it locally too
    logger.info({
      msg: "API request metric logged",
      method: req.method,
      path: req.path,
      duration_ms: duration,
    });
  });
  next();
});


// -----------------------------
// 5️⃣ Health check
// -----------------------------
app.get(['/healthz', '/healthz/'], async (req, res) => {
  try {
    await HealthCheck.create({});
    setNoCache(res);
    logger.info("rutuja healthz test");
    return res.status(200).end();
  } catch (err) {
    logger.warn({ msg: 'DB insert failed', err: err.message });
    setNoCache(res);
    return res.status(503).end();
  }
});

// -----------------------------
// 6️⃣ Register routes
// -----------------------------
const userRoutes = require('../routes/userRoutes');
app.use('/v1', userRoutes);

const productRoutes = require('../routes/productRoutes');
app.use('/v1', productRoutes);

const imageRoutes = require('../routes/imageRoutes');
app.use('/v1', imageRoutes);

// -----------------------------
// 7️⃣ Fallback + global handler
// -----------------------------
app.use((req, res) => res.status(404).json({ message: 'Not Found' }));
const errorHandler = require('../middleware/errorHandler');
app.use(errorHandler);

module.exports = { app, db, logger };

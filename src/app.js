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
  metricsClient = new StatsD({ host: 'localhost', port: 8125 });
  logger.info('Metrics client initialized');
} else {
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
  if (req.is('multipart/form-data')) {
    return next();
  }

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

// 🔹 UPDATED: Metrics middleware (now filters by path)
app.use((req, res, next) => {
  // Track only /v1/user, /v1/product, /v1/image, or /healthz
  const trackablePaths = [
    /^\/v1\/user/,
    /^\/v1\/product/,
    /^\/v1\/image/,
    /^\/healthz\/?$/
  ];

  const shouldTrack = trackablePaths.some((regex) => regex.test(req.path));
  if (!shouldTrack) {
    return next();
  }

  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;

    // Normalize path (avoid invalid CloudWatch characters)
    const path = req.path.replace(/\//g, "_").replace(/\./g, "_") || "root";
    const baseMetric = `api_${req.method}__${path}`;

    // Record metrics
    metricsClient.increment(`${baseMetric}_count`);
    metricsClient.timing(`${baseMetric}_latency`, duration);

    // Optional: local log for debugging
    logger.info({
      msg: "Tracked API metric logged",
      method: req.method,
      path: req.path,
      status: res.statusCode,
      duration_ms: duration,
    });
  });

  next();
});

// -----------------------------
// 5️⃣ Health check
// -----------------------------
app.get(['/healthz', '/healthz/'], async (req, res) => {
  logger.info("healthz endpoint called for assignment 9 code review Rutuja");
  try {
    await HealthCheck.create({});
    setNoCache(res);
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

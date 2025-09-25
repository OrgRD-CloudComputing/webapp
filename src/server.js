// src/server.js (CommonJS)
const express = require('express');
const dotenv = require('dotenv');
const pino = require('pino');

// load env
dotenv.config();

// load Sequelize models (CommonJS bundle from sequelize-cli)
const db = require('../models'); 
const { sequelize, HealthCheck } = db;

const app = express();
const logger = pino({ level: process.env.LOG_LEVEL || 'info', base: null });

const setNoCache = (res) => { 
  res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.set('Pragma', 'no-cache'); 
  res.set('X-Content-Type-Options', 'nosniff'); 
};

// ================== CONTENT-TYPE CHECK (Assignment 2 Enhancement) ==================
app.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
    const contentType = req.headers['content-type'];
    if (!contentType || !contentType.includes('application/json')) {
      return res.status(415).json({ message: 'Content-Type must be application/json' });
    }
  }
  next();
});

app.use(express.json()); // parse JSON body for POST/PUT

// ================== MALFORMED JSON HANDLER ==================
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({ message: "Malformed JSON" });
  }
  next(err);
});

// ================== HEALTHZ ROUTE (Assignment 1) ==================
app.use(['/healthz', '/healthz/'], (req, res, next) => {
  if (req.method !== 'GET') {
    setNoCache(res);
    return res.status(405).end();
  }
  next();
});

app.use(['/healthz', '/healthz/'], (req, res, next) => {
  const hasCL = Number(req.headers['content-length'] || 0) > 0;
  const hasTE = (req.headers['transfer-encoding'] || '').length > 0;
  if (hasCL || hasTE) {
    setNoCache(res);
    return res.status(400).end();
  }
  next();
});

app.use(['/healthz', '/healthz/'], (req, res, next) => {
  if (Object.keys(req.query).length > 0) {
    setNoCache(res);
    return res.status(400).end();
  }
  next();
});

app.get(['/healthz', '/healthz/'], async (req, res) => {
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

// ================== NEW ROUTES (Assignment 2) ==================
const userRoutes = require('../routes/userRoutes'); 
logger.info("userRoutes imported in server.js");
app.use('/v1', userRoutes);

const productRoutes = require('../routes/productRoutes');
logger.info("productRoutes imported in server.js");
app.use('/v1', productRoutes);

// 404 for everything else (return JSON)
app.use((req, res) => res.status(404).json({ message: "Not Found" }));

// Start server
const port = Number(process.env.PORT || 8080);
app.listen(port, async () => {
  try {
    await sequelize.authenticate();
    logger.info({ msg: `DB connected, server listening on :${port}` });
  } catch (err) {
    logger.error({ msg: 'DB connection failed', err: err.message });
  }
});

// process-level guards
process.on('unhandledRejection', (reason) =>
  logger.error({ msg: 'UnhandledRejection', reason })
);
process.on('uncaughtException', (err) =>
  logger.error({ msg: 'UncaughtException', err })
);

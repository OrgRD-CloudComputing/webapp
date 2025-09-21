// src/server.js (CommonJS)
const express = require('express');
const dotenv = require('dotenv');
const pino = require('pino');

// load env
dotenv.config();

// load Sequelize models (CommonJS bundle from sequelize-cli)
// NOTE: server.js is inside src/, so go up one level
const db = require('../models'); // this resolves to ../models/index.js
const { sequelize, HealthCheck } = db;

const app = express();
const logger = pino({ level: process.env.LOG_LEVEL || 'info', base: null });

const setNoCache = (res) => { 
  res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.set('Pragma', 'no-cache'); 
  res.set('X-Content-Type-Options', 'nosniff'); 
};

// Only GET allowed -> 405 for others (including HEAD)
app.use(['/healthz', '/healthz/'], (req, res, next) => {
  if (req.method !== 'GET') {
    setNoCache(res);
    return res.status(405).end();
  }
  next();
});

// GET must not have a request body -> 400
app.use(['/healthz', '/healthz/'], (req, res, next) => {
  const hasCL = Number(req.headers['content-length'] || 0) > 0;
  const hasTE = (req.headers['transfer-encoding'] || '').length > 0;
  if (hasCL || hasTE) {
    setNoCache(res);
    return res.status(400).end();
  }
  next();
});

// Reject query params -> 400
app.use(['/healthz', '/healthz/'], (req, res, next) => {
  if (Object.keys(req.query).length > 0) {
    setNoCache(res);
    return res.status(400).end(); // reject /healthz?id=1 etc.
  }
  next();
});

// Insert row -> 200 on success, 503 on failure. Empty body.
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

// 404 for everything else (empty body is fine)
app.use((req, res) => res.status(404).end());

// Start server; log DB connectivity
const port = Number(process.env.PORT || 8080);
app.listen(port, async () => {
  try {
    await sequelize.authenticate();
    logger.info({ msg: `DB connected, server listening on :${port}` });
  } catch (err) {
    logger.error({ msg: 'DB connection failed', err: err.message });
  }
});

// TODO unnecessary for this assignment but implemented for later log usage
// process-level guards
process.on('unhandledRejection', (reason) =>
  logger.error({ msg: 'UnhandledRejection', reason })
);
process.on('uncaughtException', (err) =>
  logger.error({ msg: 'UncaughtException', err })
);

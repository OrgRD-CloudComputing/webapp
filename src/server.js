const { app, db, logger } = require("./app");
const { sequelize } = db;
const StatsD = require("node-statsd");

// Initialize StatsD client — CloudWatch agent listens on port 8125
const metricsClient = new StatsD({ host: "localhost", port: 8125 });

const port = Number(process.env.PORT || 8080);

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

app.listen(port, async () => {
  try {
    await sequelize.authenticate();
    logger.info({ msg: `DB connected, server listening on :${port}` });
  } catch (err) {
    logger.error({ msg: "DB connection failed", err: err.message });
  }
});

// PROCESS GUARDS
process.on("unhandledRejection", (reason) =>
  logger.error({ msg: "UnhandledRejection", reason })
);
process.on("uncaughtException", (err) =>
  logger.error({ msg: "UncaughtException", err })
);

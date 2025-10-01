const { app, db, logger } = require("./app");
const { sequelize } = db;

const port = Number(process.env.PORT || 8080);

app.listen(port, async () => {
  try {
    await sequelize.authenticate();
    logger.info({ msg: `DB connected, server listening on :${port}` });
  } catch (err) {
    logger.error({ msg: 'DB connection failed', err: err.message });
  }
});

// PROCESS GUARDS 
process.on('unhandledRejection', (reason) =>
  logger.error({ msg: 'UnhandledRejection', reason })
);
process.on('uncaughtException', (err) =>
  logger.error({ msg: 'UncaughtException', err })
);

require('dotenv').config();

module.exports = {
  development: {
    username: process.env.POSTGRES_USER || "app_user",
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DB || "app_db",
    host: process.env.DB_HOST || "127.0.0.1",
    port: process.env.DB_PORT || 5433,
    dialect: "postgres",
    timezone: "UTC",
    dialectOptions: {
      useUTC: true
    }
  },
  test: {
    username: process.env.POSTGRES_TEST_USER || "test_user",
    password: process.env.POSTGRES_TEST_PASSWORD || "test_pass",
    database: process.env.POSTGRES_TEST_DB || "app_test",
    host: process.env.TEST_DB_HOST || "127.0.0.1",
    port: process.env.TEST_DB_PORT || 5434,
    dialect: "postgres",
    timezone: "UTC",
    dialectOptions: {
      useUTC: true
    },
    logging: false // silence SQL logs during tests
  }
};

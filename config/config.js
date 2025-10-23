require('dotenv').config();

module.exports = {
  development: {
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 5432,
    dialect: "postgres",
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: false
      }
    },
    define: {
      timestamps: false
    },
    logging: false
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

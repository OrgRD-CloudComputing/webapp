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
  }
};

/**
 * Global error handling middleware for Express applications.
 * Logs errors and returns consistent JSON responses.
 * Handles Sequelize-specific errors (connection, validation,
 * and unique constraint) with appropriate messages,
 * and falls back to a 500 Internal Server Error.
 *
 * @param {*} err - The error object passed from previous middleware or route handlers.
 * @param {*} req - The Express request object representing the HTTP request.
 * @param {*} res - The Express response object used to send the HTTP response.
 * @param {*} next - The Express next middleware function for error delegation.
 * @returns {void} Sends a JSON response with status code and error message.
 */
module.exports = (err, req, res, next) => {
  console.error("Global error handler caught:", err);

  // If headers are already sent, delegate to Express default handler
  if (res.headersSent) {
    return next(err);
  }


  // Database connection errors
  if (err.name?.startsWith("SequelizeConnection")) {
    return res
      .status(503)
      .json({ message: "Service unavailable: database not reachable" });
  }

  // Sequelize validation error
  if (err.name === "SequelizeValidationError") {
    return res
      .status(400)
      .json({ message: err.errors?.[0]?.message || "Validation error" });
  }

  // Sequelize unique constraint violation
  if (err.name === "SequelizeUniqueConstraintError") {
    return res
      .status(400)
      .json({ message: "Duplicate value violates unique constraint" });
  }

  // ================== DEFAULT FALLBACK ==================
  res.status(500).json({ message: "Internal server error" });
};

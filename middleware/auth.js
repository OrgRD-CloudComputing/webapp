const bcrypt = require("bcrypt");
const { User } = require("../models");

/**
 * Basic authentication middleware for Express applications.
 * Validates user credentials sent in the Authorization header using Basic Auth.
 * Steps:
 *  1. Verifies the Authorization header format.
 *  2. Decodes Base64 credentials (email:password).
 *  3. Looks up the user in the database.
 *  4. Compares the hashed password with bcrypt.
 *  5. Attaches the authenticated user to the request object if valid.
 *
 * @param {*} req - The Express request object containing headers and user input.
 * @param {*} res - The Express response object used to send HTTP responses.
 * @param {*} next - The Express next middleware function to pass control.
 * @returns {void} Sends 401/403 JSON response on authentication failure,
 *                 or calls next() on success.
 */
const basicAuth = async (req, res, next) => {
  try {
    console.log("Auth middleware triggered");

    // Check for Authorization header
    const authHeader = req.headers["authorization"];
    if (!authHeader || !authHeader.startsWith("Basic ")) {
      console.log("No or invalid Authorization header");
      return res.status(401).json({ message: "Unauthorized: missing or invalid Authorization header" });
    }

    // Decode Base64(email:password) 
    const base64Credentials = authHeader.split(" ")[1];
    const credentials = Buffer.from(base64Credentials, "base64").toString("ascii");
    const [email, password] = credentials.split(":");
    console.log(`Parsed credentials - email: ${email}`);

    // Look up user 
    const user = await User.findOne({ where: { email } });
    if (!user) {
    console.log("User not found");
    return res.status(401).json({ message: "Unauthorized: user not found" });
    }
    console.log("User found in DB, checking password...");

    // Compare hashed password
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      console.log("Invalid password");
      return res.status(401).json({ message: "Unauthorized: invalid credentials" });
    }

    // Attach user to request
    console.log("Auth successful, attaching user to req");
    req.user = user;
    next();

  } catch (err) {
    console.error("Auth error:", err);
    next(err);
  }
};

module.exports = basicAuth;

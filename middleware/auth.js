// middleware/auth.js
const bcrypt = require("bcrypt");
const { User } = require("../models");

const basicAuth = async (req, res, next) => {
  try {
    console.log("Auth middleware triggered");

    // ========== 1. Check for Authorization header ==========
    const authHeader = req.headers["authorization"];
    if (!authHeader || !authHeader.startsWith("Basic ")) {
      console.log("No or invalid Authorization header");
      return res.status(401).json({ message: "Unauthorized: missing or invalid Authorization header" });
    }

    // ========== 2. Decode Base64(email:password) ==========
    const base64Credentials = authHeader.split(" ")[1];
    const credentials = Buffer.from(base64Credentials, "base64").toString("ascii");
    const [email, password] = credentials.split(":");
    console.log(`Parsed credentials -> email: ${email}`);

    // ========== 3. Look up user ==========
    const user = await User.findOne({ where: { email } });
    if (!user) {
      console.log("User not found");
      return res.status(403).json({ message: "Forbidden: user not found" });
    }
    console.log("User found in DB, checking password...");

    // ========== 4. Compare hashed password ==========
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      console.log("Invalid password");
      return res.status(403).json({ message: "Forbidden: invalid credentials" });
    }

    // ========== 5. Attach user to request ==========
    console.log("Auth successful, attaching user to req");
    req.user = user;
    next();

  } catch (err) {
    console.error("Auth error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

module.exports = basicAuth;

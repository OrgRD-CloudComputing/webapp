const bcrypt = require("bcrypt");
const { User } = require("../models");
const pino = require("pino");
const logger = pino({ level: process.env.LOG_LEVEL || "info", base: null });

/**
 * Create User
 * POST /v1/user
 */
const createUser = async (req, res, next) => {
  try {
    logger.info({ body: req.body }, "➡️ Incoming request to create user");

    const { username, password, first_name, last_name } = req.body;
    const email = username;

    if (!email || !password || !first_name || !last_name) {
      logger.warn("❌ Missing required fields in request body");
      return res.status(400).json({ message: "Missing required fields" });
    }

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      logger.warn({ email }, "⚠️ Attempt to create user that already exists");
      return res.status(400).json({ message: "User already exists" });
    }

    logger.info({ email }, "🔐 Hashing password for new user");
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      email,
      password: hashedPassword,
      first_name,
      last_name,
    });

    logger.info(
      { userId: newUser.id, email: newUser.email },
      "✅ User created successfully"
    );

    return res.status(201).json({
      id: newUser.id,
      username: newUser.email,
      first_name: newUser.first_name,
      last_name: newUser.last_name,
      account_created: newUser.account_created,
      account_updated: newUser.account_updated,
    });
  } catch (err) {
    logger.error({ err }, "💥 Error while creating user");
    next(err);
  }
};

/**
 * Get User
 * GET /v1/user/:userId
 */
const getUser = async (req, res, next) => {
  try {
    const { userId } = req.params;
    logger.info({ userId }, "➡️ Incoming request to get user details");

    if (!req.user) {
      logger.warn("❌ Unauthorized request - missing authenticated user");
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (String(req.user.id) !== String(userId)) {
      logger.warn(
        { authUserId: req.user.id, requestedUserId: userId },
        "🚫 Forbidden - user tried to access another account"
      );
      return res.status(403).json({ message: "Forbidden" });
    }

    await req.user.reload();
    logger.info({ userId }, "✅ Successfully fetched user details");

    return res.status(200).json({
      id: req.user.id,
      username: req.user.email,
      first_name: req.user.first_name,
      last_name: req.user.last_name,
      account_created: req.user.account_created,
      account_updated: req.user.account_updated,
    });
  } catch (err) {
    logger.error({ err }, "💥 Error while fetching user");
    next(err);
  }
};

/**
 * Update User
 * PUT /v1/user/:userId
 */
const updateUser = async (req, res, next) => {
  try {
    const { userId } = req.params;
    logger.info({ userId }, "➡️ Incoming request to update user");

    if (!req.user) {
      logger.warn("❌ Unauthorized update request");
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (String(req.user.id) !== String(userId)) {
      logger.warn(
        { authUserId: req.user.id, requestedUserId: userId },
        "🚫 Forbidden - user attempted to update another account"
      );
      return res.status(403).json({ message: "Forbidden" });
    }

    const { first_name, last_name, password, email, username, account_created } =
      req.body;

    if (email || username || account_created) {
      logger.warn("⚠️ Attempt to update immutable fields");
      return res.status(400).json({ message: "Cannot update these fields" });
    }

    let updatedFields = {};
    if (first_name) {
      if (typeof first_name !== "string") {
        logger.warn("❌ Invalid first_name type");
        return res.status(400).json({ message: "Invalid first_name" });
      }
      updatedFields.first_name = first_name;
    }
    if (last_name) {
      if (typeof last_name !== "string") {
        logger.warn("❌ Invalid last_name type");
        return res.status(400).json({ message: "Invalid last_name" });
      }
      updatedFields.last_name = last_name;
    }
    if (password) {
      logger.info("🔐 Hashing updated password");
      const hashedPassword = await bcrypt.hash(password, 10);
      updatedFields.password = hashedPassword;
    }

    if (Object.keys(updatedFields).length === 0) {
      logger.warn("⚠️ No valid fields provided for update");
      return res.status(400).json({ message: "No valid fields to update" });
    }

    updatedFields.account_updated = new Date();
    await req.user.update(updatedFields);

    logger.info({ userId }, "✅ User updated successfully");
    return res.status(204).end();
  } catch (err) {
    logger.error({ err }, "💥 Error while updating user");
    next(err);
  }
};

module.exports = { createUser, getUser, updateUser };

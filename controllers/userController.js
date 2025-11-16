const bcrypt = require("bcrypt");
const { v4: uuidv4 } = require("uuid");
const { User } = require("../models");
const publishToSns = require("../utils/snsClient");
const pino = require("pino");
const logger = pino({ level: process.env.LOG_LEVEL || "info", base: null });

/**
 * Create User
 * POST /v1/user
 */
const createUser = async (req, res, next) => {
  logger.info("🟦 DEBUG: Entered createUser API");

  logger.info({
    SNS_TOPIC_ARN: process.env.SNS_TOPIC_ARN,
    AWS_REGION: process.env.AWS_REGION,
  }, "🟦 DEBUG: Environment variables inside createUser");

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

    // Generate verification token (UUID) valid for 1 minute
    const token = uuidv4();
    const expiry = new Date(Date.now() + 1 * 60 * 1000); // 1 minute expiry

    const newUser = await User.create({
      email,
      password: hashedPassword,
      first_name,
      last_name,
      verification_token: token,
      token_expiry: expiry,
      email_verified: false,
    });

    logger.info({
      email,
      token,
      SNS_TOPIC_ARN: process.env.SNS_TOPIC_ARN,
    }, "🟦 DEBUG: About to publish SNS message");


    // ✅ Publish message to SNS topic with email + token
    await publishToSns(process.env.SNS_TOPIC_ARN, {
      email,
      token,
    });

    logger.info("🟩 DEBUG: publishToSns() returned (no error thrown)");

    logger.info(
      { userId: newUser.id, email: newUser.email },
      "✅ User created successfully and SNS message published"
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
 * Verify Email
 * GET /validateEmail?email=<email>&token=<uuid>
 */
const validateEmail = async (req, res, next) => {
  try {
    const { email, token } = req.query;

    logger.info({ email, token }, "➡️ Incoming email verification request");

    if (!email || !token) {
      logger.warn("❌ Missing email or token in query params");
      return res.status(400).json({ message: "Email and token are required" });
    }

    // ✅ Find user by email
    const user = await User.findOne({ where: { email } });

    if (!user) {
      logger.warn({ email }, "⚠️ No user found for verification");
      return res.status(404).json({ message: "User not found" });
    }

    if (user.email_verified) {
      logger.info({ email }, "ℹ️ User already verified");
      return res.status(200).json({ message: "Email already verified" });
    }

    // ✅ Check token match
    if (user.verification_token !== token) {
      logger.warn({ email }, "❌ Invalid verification token");
      return res.status(400).json({ message: "Invalid verification token" });
    }

    // ✅ Check token expiry
    const now = new Date();
    if (now > new Date(user.token_expiry)) {
      logger.warn({ email }, "⏰ Verification token expired");
      return res.status(400).json({ message: "Verification link has expired" });
    }

    // ✅ Mark email as verified and clear token
    user.email_verified = true;
    user.verification_token = null;
    user.token_expiry = null;
    await user.save();

    logger.info({ email }, "✅ Email verified successfully");

    return res.status(200).json({ message: "Email verified successfully!" });
  } catch (err) {
    logger.error({ err }, "💥 Error verifying email");
    return res.status(500).json({ message: "Internal server error" });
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
      email_verified: req.user.email_verified,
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

module.exports = { createUser, validateEmail, getUser, updateUser };
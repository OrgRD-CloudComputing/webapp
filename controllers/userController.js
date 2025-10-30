const bcrypt = require("bcrypt");
const { User } = require("../models");
const pino = require('pino');
const logger = pino({ level: process.env.LOG_LEVEL || 'info', base: null });

/**
 * Create User
 * POST /v1/user
 */
const createUser = async (req, res, next) => {
  try {
    logger.info("Creatin user with request body ", req.user.id);
    const { username, password, first_name, last_name } = req.body;
    const email = username;

    if (!email || !password || !first_name || !last_name) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      email,
      password: hashedPassword,
      first_name,
      last_name,
    });
    logger.info("Created user");
    return res.status(201).json({
      id: newUser.id,
      username: newUser.email,
      first_name: newUser.first_name,
      last_name: newUser.last_name,
      account_created: newUser.account_created,
      account_updated: newUser.account_updated,
    });
  } catch (err) {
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

    console.log("req.user.id from DB:", req.user.id);
    console.log("userId from URL param:", userId);


    // must be authenticated
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    // only allow self
    if (String(req.user.id) !== String(userId)) {
  return res.status(403).json({ message: "Forbidden" });
    }

    await req.user.reload();

    return res.status(200).json({
      id: req.user.id,
      username: req.user.email,
      first_name: req.user.first_name,
      last_name: req.user.last_name,
      account_created: req.user.account_created,
      account_updated: req.user.account_updated,
    });
  } catch (err) {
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

    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (String(req.user.id) !== String(userId)) {
  return res.status(403).json({ message: "Forbidden" });
    }

    const { first_name, last_name, password, email, username, account_created } =
      req.body;

    // forbid updates to immutable fields
    if (email || username || account_created) {
      return res.status(400).json({ message: "Cannot update these fields" });
    }

    let updatedFields = {};
    if (first_name) {
      if (typeof first_name !== "string") {
        return res.status(400).json({ message: "Invalid first_name" });
      }
      updatedFields.first_name = first_name;
    }
    if (last_name) {
      if (typeof last_name !== "string") {
        return res.status(400).json({ message: "Invalid last_name" });
      }
      updatedFields.last_name = last_name;
    }
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      updatedFields.password = hashedPassword;
    }

    if (Object.keys(updatedFields).length === 0) {
      return res.status(400).json({ message: "No valid fields to update" });
    }

    updatedFields.account_updated = new Date();
    await req.user.update(updatedFields);

    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};

module.exports = { createUser, getUser, updateUser };

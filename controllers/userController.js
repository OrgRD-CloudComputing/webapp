const bcrypt = require("bcrypt");
const { User } = require("../models");

/**
 * Creates a new user account.
 * - Validates required fields (email, password, first_name, last_name).
 * - Checks for duplicate email.
 * - Hashes the password before saving.
 * - Returns user details (without password).
 *
 * @param {*} req - Express request object containing user input in body.
 * @param {*} res - Express response object used to send the response.
 * @param {*} next - Express next middleware function for error handling.
 * @returns {void} Sends 201 with created user details or 400 on validation error.
 */
const createUser = async (req, res, next) => {
  try {
    const { email, password, first_name, last_name } = req.body;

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

    return res.status(201).json({
      id: newUser.id,
      username: newUser.email, // map email → username
      first_name: newUser.first_name,
      last_name: newUser.last_name,
      account_created: newUser.account_created,
      account_updated: newUser.account_updated,
    });
  } catch (err) {
    next(err); // delegate to global error handler
  }
};

/**
 * Retrieves details of the authenticated user (self).
 * - Requires user to be attached to req.user by auth middleware.
 * - Reloads from DB to ensure fresh data.
 *
 * @param {*} req - Express request object containing authenticated user.
 * @param {*} res - Express response object used to send the response.
 * @param {*} next - Express next middleware function for error handling.
 * @returns {void} Sends 200 with user details or 401 if unauthorized.
 */
const getUserSelf = async (req, res, next) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    await user.reload(); // ensure DB access

    return res.status(200).json({
      id: user.id,
      username: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      account_created: user.account_created,
      account_updated: user.account_updated,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Updates allowed fields of the authenticated user (self).
 * - Forbids updates to email, username, and account_created.
 * - Allows updating first_name, last_name, and password (hashed).
 * - Sets account_updated timestamp automatically.
 *
 * @param {*} req - Express request object containing update data in body.
 * @param {*} res - Express response object used to send the response.
 * @param {*} next - Express next middleware function for error handling.
 * @returns {void} Sends 204 on success, or 400 if invalid update request.
 */
const updateUserSelf = async (req, res, next) => {
  try {
    const user = req.user;
    const { first_name, last_name, password, email, username, account_created } =
      req.body;

    // Reject forbidden fields
    if (email || username || account_created) {
      return res.status(400).json({ message: "Cannot update these fields" });
    }

    let updatedFields = {};
    if (first_name) updatedFields.first_name = first_name;
    if (last_name) updatedFields.last_name = last_name;
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      updatedFields.password = hashedPassword;
    }

    if (Object.keys(updatedFields).length === 0) {
      return res.status(400).json({ message: "No valid fields to update" });
    }

    updatedFields.account_updated = new Date();
    await user.update(updatedFields);

    return res.status(204).end(); // assignment spec
  } catch (err) {
    next(err);
  }
};

module.exports = { createUser, getUserSelf, updateUserSelf };

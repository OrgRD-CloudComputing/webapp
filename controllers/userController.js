const bcrypt = require("bcrypt");
const { User } = require("../models");

// ============ CREATE USER ============
const createUser = async (req, res) => {
  try {
    const { email, password, first_name, last_name } = req.body;

    // Validate input
    if (!email || !password || !first_name || !last_name) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // Check for duplicate email
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const newUser = await User.create({
      email,
      password: hashedPassword,
      first_name,
      last_name,
    });

    // Return without password, map email -> username
    return res.status(201).json({
      id: newUser.id,
      username: newUser.email,   // username to email mapped here
      first_name: newUser.first_name,
      last_name: newUser.last_name,
      account_created: newUser.account_created,
      account_updated: newUser.account_updated,
    });
  } catch (err) {
    console.error("Error in createUser:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

// ============ GET USER (SELF) ============
const getUserSelf = async (req, res) => {
  try {
    const user = req.user; // populated by middleware
    
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    // Return without password, map email -> username
    return res.status(200).json({
      id: user.id,
      username: user.email,   // mapped here
      first_name: user.first_name,
      last_name: user.last_name,
      account_created: user.account_created,
      account_updated: user.account_updated,
    });
  } catch (err) {
    console.error("Error in getUser:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

// =============== UPDATE USER (SELF) ========================
const updateUserSelf = async (req, res) => {
  try {
    const user = req.user; // from auth middleware

    // Allowed fields for update
    const allowedFields = ["first_name", "last_name", "password"];
    const requestFields = Object.keys(req.body);

    // Reject if body contains username/email/account_created/account_updated/id or anything unexpected
    const invalidFields = requestFields.filter(f => !allowedFields.includes(f));
    if (invalidFields.length > 0) {
      return res.status(400).json({ message: "Invalid fields in request body" });
    }

    let updatedFields = {};

    if (req.body.first_name) updatedFields.first_name = req.body.first_name;
    if (req.body.last_name) updatedFields.last_name = req.body.last_name;
    if (req.body.password) {
      const hashedPassword = await bcrypt.hash(req.body.password, 10);
      updatedFields.password = hashedPassword;
    }

    if (Object.keys(updatedFields).length === 0) {
      return res.status(400).json({ message: "No valid fields to update" });
    }

    updatedFields.account_updated = new Date();

    await user.update(updatedFields);

    // Requirement: 204 No Content
    return res.status(204).end();
  } catch (err) {
    console.error("Error in updateUserSelf:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

module.exports = { createUser, getUserSelf, updateUserSelf };

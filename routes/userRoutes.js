const express = require("express");
const { createUser, getUser, updateUser } = require("../controllers/userController");
const basicAuth = require("../middleware/auth");

const router = express.Router();

// Create User (public)
router.post("/user", createUser);

// Get User (by id, requires auth)
router.get("/user/:userId", basicAuth, getUser);

// Update User (by id, requires auth)
router.put("/user/:userId", basicAuth, updateUser);

router.get("/ping", (req, res) => {
  res.send("pong");
});

module.exports = router;

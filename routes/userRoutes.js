const express = require("express");
const { createUser,validateEmail, getUser, updateUser } = require("../controllers/userController");
const basicAuth = require("../middleware/auth");

const router = express.Router();

// Create User (public)
router.post("/user", createUser);

//verify email 
router.get("/validateEmail", validateEmail);

// Get User (by id, requires auth)
router.get("/user/:userId", basicAuth, getUser);

// Update User (by id, requires auth)
router.put("/user/:userId", basicAuth, updateUser);

router.get("/ping", (req, res) => {
  res.send("pong");
});

module.exports = router;

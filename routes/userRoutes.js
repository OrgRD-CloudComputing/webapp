const express = require("express");
const { createUser, getUserSelf, updateUserSelf } = require("../controllers/userController");
const basicAuth = require("../middleware/auth"); 

const router = express.Router();

// Create User
router.post("/user", createUser);

console.log("userRoutes file executed");

// Get User (self) → requires auth
router.get("/user/self", basicAuth, getUserSelf);

router.get("/ping", (req, res) => {
  res.send("pong");
});

// Update User (self)
router.put("/user/self", basicAuth, updateUserSelf);


console.log("userRoutes loaded");


module.exports = router;


const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser,
    getMe,
    resetPassword
} = require("../controllers/authController");

const protect = require("../middleware/authMiddleware");

// Register
router.post("/register", registerUser);

// Login
router.post("/login", loginUser);

// Reset a forgotten password
router.post("/reset-password", resetPassword);

// Get current logged-in user
router.get("/me", protect, getMe);

module.exports = router;

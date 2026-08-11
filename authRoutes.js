const express = require("express");
const router = express.Router();

const { login, logout, me } = require("../controllers/authController");
const { requireAuth } = require("../middleware/auth");
const { loginLimiter } = require("../middleware/rateLimiter");
const { loginValidationRules, handleValidation } = require("../middleware/validators");

// POST /api/admin/login
router.post("/login", loginLimiter, loginValidationRules, handleValidation, login);

// POST /api/admin/logout
router.post("/logout", requireAuth, logout);

// GET /api/admin/me
router.get("/me", requireAuth, me);

module.exports = router;

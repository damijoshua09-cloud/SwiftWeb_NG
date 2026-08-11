const express = require("express");
const router = express.Router();

const { submitInquiry } = require("../controllers/contactController");
const { contactLimiter } = require("../middleware/rateLimiter");
const { contactValidationRules, handleValidation } = require("../middleware/validators");

// POST /api/contact
router.post("/", contactLimiter, contactValidationRules, handleValidation, submitInquiry);

module.exports = router;

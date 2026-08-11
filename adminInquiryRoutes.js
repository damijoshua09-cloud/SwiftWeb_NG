const express = require("express");
const router = express.Router();

const {
  listInquiries,
  updateInquiryStatus,
  deleteInquiry,
} = require("../controllers/inquiryController");
const { requireAuth } = require("../middleware/auth");

// Every route in this file requires a valid admin session.
router.use(requireAuth);

// GET /api/admin/inquiries
router.get("/", listInquiries);

// PATCH /api/admin/inquiries/:id
router.patch("/:id", updateInquiryStatus);

// DELETE /api/admin/inquiries/:id
router.delete("/:id", deleteInquiry);

module.exports = router;

const express = require("express");
const router = express.Router();

const {
  listPublicProjects,
  listAllProjectsAdmin,
  createProject,
  updateProject,
  deleteProject,
} = require("../controllers/portfolioController");
const { requireAuth } = require("../middleware/auth");
const { upload } = require("../middleware/upload");
const { portfolioValidationRules, handleValidation } = require("../middleware/validators");

// ------- Public -------
// GET /api/portfolio  (used by the existing frontend to load projects dynamically)
router.get("/", listPublicProjects);

// ------- Admin (protected) -------
// GET /api/admin/portfolio
router.get("/admin", requireAuth, listAllProjectsAdmin);

// POST /api/admin/portfolio
router.post(
  "/admin",
  requireAuth,
  upload.single("image"),
  portfolioValidationRules,
  handleValidation,
  createProject
);

// PUT /api/admin/portfolio/:id
router.put(
  "/admin/:id",
  requireAuth,
  upload.single("image"),
  portfolioValidationRules,
  handleValidation,
  updateProject
);

// DELETE /api/admin/portfolio/:id
router.delete("/admin/:id", requireAuth, deleteProject);

module.exports = router;

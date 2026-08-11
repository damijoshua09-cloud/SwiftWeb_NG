const fs = require("fs");
const path = require("path");
const { query } = require("../config/db");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");

function idIsValid(id) {
  return /^\d+$/.test(id);
}

/**
 * GET /api/portfolio
 * Public endpoint — the existing frontend portfolio section calls this to
 * load projects dynamically. Optional ?category=branding|design|dev.
 */
async function listPublicProjects(req, res, next) {
  try {
    const { category } = req.query;
    const conditions = [];
    const params = [];

    if (category && ["branding", "design", "dev"].includes(category)) {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const result = await query(
      `SELECT id, title, category, description, technologies, image_url, featured, created_at
       FROM portfolio_projects
       ${whereClause}
       ORDER BY featured DESC, sort_order ASC, created_at DESC`,
      params
    );

    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/portfolio — same data, but for the admin dashboard
 * (no category filter needed there since it manages everything).
 */
async function listAllProjectsAdmin(req, res, next) {
  try {
    const result = await query(
      `SELECT id, title, category, description, technologies, image_url, featured, sort_order, created_at, updated_at
       FROM portfolio_projects
       ORDER BY created_at DESC`
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/admin/portfolio
 * multipart/form-data with fields: title, category, description,
 * technologies, featured, and an optional "image" file.
 */
async function createProject(req, res, next) {
  try {
    const { title, category, description, technologies, featured } = req.body;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const result = await query(
      `INSERT INTO portfolio_projects (title, category, description, technologies, image_url, featured)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [title, category, description, technologies || null, imageUrl, !!featured]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/admin/portfolio/:id
 * Same fields as create. If a new image is uploaded, the old image file
 * is deleted from disk. If no new image is sent, the existing image is kept.
 */
async function updateProject(req, res, next) {
  try {
    const { id } = req.params;
    if (!idIsValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid project id." });
    }

    const existing = await query("SELECT * FROM portfolio_projects WHERE id = $1", [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Project not found." });
    }

    const { title, category, description, technologies, featured } = req.body;
    let imageUrl = existing.rows[0].image_url;

    if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`;
      // Clean up the old image file, if there was one.
      const oldPath = existing.rows[0].image_url;
      if (oldPath && oldPath.startsWith("/uploads/")) {
        const oldFilePath = path.join(UPLOAD_DIR, path.basename(oldPath));
        fs.unlink(oldFilePath, () => {}); // best-effort, ignore errors
      }
    }

    const result = await query(
      `UPDATE portfolio_projects
       SET title = $1, category = $2, description = $3, technologies = $4,
           image_url = $5, featured = $6, updated_at = NOW()
       WHERE id = $7
       RETURNING *`,
      [title, category, description, technologies || null, imageUrl, !!featured, id]
    );

    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/admin/portfolio/:id
 */
async function deleteProject(req, res, next) {
  try {
    const { id } = req.params;
    if (!idIsValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid project id." });
    }

    const result = await query("DELETE FROM portfolio_projects WHERE id = $1 RETURNING image_url", [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Project not found." });
    }

    const imageUrl = result.rows[0].image_url;
    if (imageUrl && imageUrl.startsWith("/uploads/")) {
      const filePath = path.join(UPLOAD_DIR, path.basename(imageUrl));
      fs.unlink(filePath, () => {});
    }

    res.json({ success: true, message: "Project deleted." });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listPublicProjects,
  listAllProjectsAdmin,
  createProject,
  updateProject,
  deleteProject,
};

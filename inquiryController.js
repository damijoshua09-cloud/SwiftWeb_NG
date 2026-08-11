const { query } = require("../config/db");

const VALID_STATUSES = ["New", "In Progress", "Completed", "Archived"];

/**
 * GET /api/admin/inquiries
 * Supports optional query params:
 *   ?status=New|In Progress|Completed|Archived
 *   ?search=free text (matches name, email, service, or message)
 *   ?page=1&limit=20
 */
async function listInquiries(req, res, next) {
  try {
    const { status, search } = req.query;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    if (status && VALID_STATUSES.includes(status)) {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }

    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      const idx = params.length;
      conditions.push(
        `(name ILIKE $${idx} OR email ILIKE $${idx} OR service ILIKE $${idx} OR message ILIKE $${idx})`
      );
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const countResult = await query(`SELECT COUNT(*)::int AS total FROM inquiries ${whereClause}`, params);
    const total = countResult.rows[0].total;

    params.push(limit);
    params.push(offset);
    const dataResult = await query(
      `SELECT id, name, email, phone, service, message, status, created_at
       FROM inquiries
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({
      success: true,
      data: dataResult.rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/admin/inquiries/:id
 * Body: { status: "New" | "In Progress" | "Completed" | "Archived" }
 */
async function updateInquiryStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({ success: false, message: "Invalid enquiry id." });
    }

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${VALID_STATUSES.join(", ")}.`,
      });
    }

    const result = await query(
      `UPDATE inquiries SET status = $1 WHERE id = $2
       RETURNING id, name, email, phone, service, message, status, created_at`,
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Enquiry not found." });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/admin/inquiries/:id
 */
async function deleteInquiry(req, res, next) {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({ success: false, message: "Invalid enquiry id." });
    }

    const result = await query("DELETE FROM inquiries WHERE id = $1 RETURNING id", [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Enquiry not found." });
    }

    res.json({ success: true, message: "Enquiry deleted." });
  } catch (err) {
    next(err);
  }
}

module.exports = { listInquiries, updateInquiryStatus, deleteInquiry };

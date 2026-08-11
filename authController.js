const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { query } = require("../config/db");

const COOKIE_NAME = "swiftweb_admin_token";
const isProduction = process.env.NODE_ENV === "production";

const cookieOptions = {
  httpOnly: true,
  secure: isProduction, // requires HTTPS in production
  sameSite: isProduction ? "none" : "lax",
  maxAge: 8 * 60 * 60 * 1000, // 8 hours
};

/**
 * POST /api/admin/login
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const result = await query(
      "SELECT id, email, password_hash FROM admin_users WHERE email = $1",
      [email.toLowerCase()]
    );

    // Same generic message whether the email doesn't exist or the password
    // is wrong — never reveal which one it was.
    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    const admin = result.rows[0];
    const isMatch = await bcrypt.compare(password, admin.password_hash);

    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    const token = jwt.sign(
      { id: admin.id, email: admin.email },
      process.env.SESSION_SECRET,
      { expiresIn: "8h" }
    );

    res.cookie(COOKIE_NAME, token, cookieOptions);
    res.json({ success: true, admin: { id: admin.id, email: admin.email } });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/admin/logout
 */
function logout(req, res) {
  res.clearCookie(COOKIE_NAME, cookieOptions);
  res.json({ success: true });
}

/**
 * GET /api/admin/me — lets the admin dashboard check if the current
 * session is still valid (e.g. on page load).
 */
function me(req, res) {
  res.json({ success: true, admin: req.admin });
}

module.exports = { login, logout, me };

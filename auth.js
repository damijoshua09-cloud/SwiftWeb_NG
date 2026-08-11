const jwt = require("jsonwebtoken");

/**
 * Protects admin routes. Expects a JWT in an httpOnly cookie named
 * "swiftweb_admin_token" (set at login — see controllers/authController.js).
 * httpOnly cookies can't be read by page JavaScript, which is what keeps
 * the token safe from XSS-based theft.
 */
function requireAuth(req, res, next) {
  const token = req.cookies && req.cookies.swiftweb_admin_token;

  if (!token) {
    return res.status(401).json({ success: false, message: "Not authenticated." });
  }

  try {
    const payload = jwt.verify(token, process.env.SESSION_SECRET);
    req.admin = { id: payload.id, email: payload.email };
    return next();
  } catch (err) {
    return res.status(401).json({ success: false, message: "Session expired. Please log in again." });
  }
}

module.exports = { requireAuth };
